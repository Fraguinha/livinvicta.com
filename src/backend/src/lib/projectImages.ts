import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3ServiceException } from "@aws-sdk/client-s3";
import crypto from "crypto";
import { Request, Response } from "express";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import sharp from "sharp";
import { UnsupportedFileError } from "../middlewares/uploader.js";
import s3Config from "./setup/s3.js";

const S3_DEADLINE_MS = 30_000;
const MAX_DIMENSION = 1920;
const VERSIONED_CACHE_CONTROL = "public, max-age=31536000, immutable";

const { s3, bucket } = s3Config;

export const deleteImages = async (keys: readonly string[]): Promise<void> => {
  await Promise.all(
    keys.map((key) =>
      s3
        .send(new DeleteObjectCommand({ Bucket: bucket, Key: key }), { abortSignal: AbortSignal.timeout(S3_DEADLINE_MS) })
        .catch((error) => console.error(`Failed to delete ${key}:`, error))
    )
  );
};

export const uploadImages = async (files: readonly Express.Multer.File[]): Promise<string[]> => {
  const keys: string[] = [];
  try {
    for (const file of files) {
      const body = await sharp(file.path)
        .rotate()
        .resize({ width: MAX_DIMENSION, height: MAX_DIMENSION, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 80 })
        .toBuffer()
        .catch(() => {
          throw new UnsupportedFileError("Only image files are allowed");
        });
      const key = `projects/${crypto.randomUUID()}.webp`;
      keys.push(key);
      await s3.send(
        new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: "image/webp" }),
        { abortSignal: AbortSignal.timeout(S3_DEADLINE_MS) }
      );
    }
  } catch (error) {
    await deleteImages(keys);
    throw error;
  }
  return keys;
};

export const imageVersion = (key: string): string => key.slice(key.lastIndexOf("/") + 1, key.lastIndexOf("."));

export const serveImage = async (key: string | null | undefined, req: Request, res: Response): Promise<void> => {
  if (!key) {
    res.status(404).end();
    return;
  }
  const cacheControl = req.query.v === imageVersion(key) ? VERSIONED_CACHE_CONTROL : "no-cache";
  const ifNoneMatch = req.headers["if-none-match"];
  try {
    const response = await s3.send(
      new GetObjectCommand({ Bucket: bucket, Key: key, ...(ifNoneMatch ? { IfNoneMatch: ifNoneMatch } : {}) }),
      { abortSignal: AbortSignal.timeout(S3_DEADLINE_MS) }
    );
    if (!(response.Body instanceof Readable)) {
      throw new Error("S3 returned a non-streaming response body");
    }
    res.setHeader("Content-Type", response.ContentType || "application/octet-stream");
    if (response.ContentLength !== undefined) res.setHeader("Content-Length", response.ContentLength);
    if (response.ETag) res.setHeader("ETag", response.ETag);
    res.setHeader("Cache-Control", cacheControl);
    await pipeline(response.Body, res);
  } catch (error) {
    if (res.headersSent) {
      res.destroy();
      return;
    }
    const status = error instanceof S3ServiceException ? error.$metadata.httpStatusCode : undefined;
    if (status === 304) {
      const etag = (error as S3ServiceException).$response?.headers?.etag;
      if (etag) res.setHeader("ETag", etag);
      res.setHeader("Cache-Control", cacheControl);
      res.status(304).end();
      return;
    }
    if (status === 404) {
      res.status(404).end();
      return;
    }
    console.error(`Failed to load ${key}:`, error);
    res.status(502).end();
  }
};
