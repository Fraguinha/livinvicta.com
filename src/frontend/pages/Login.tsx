import Navigation from "@/components/Navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/use-auth";
import { API_ENDPOINTS } from "@/lib/constants";
import { Navigate, useSearchParams } from "react-router-dom";

function getErrorMessage(error: string | null): string | null {
    if (!error) return null;
    if (error === "forbidden" || error === "access_denied") {
        return "Your account does not have access to this application.";
    }
    return "Single sign-on failed. Please try again.";
}

const Login = () => {
    const { user } = useAuth();
    const [searchParams] = useSearchParams();
    const error = searchParams.get("error");
    const errorMessage = getErrorMessage(error);
    const isForbidden = error === "forbidden" || error === "access_denied";

    if (user) {
        return <Navigate to="/" replace />;
    }

    return (
        <>
            <Navigation />
            <div className="min-h-screen bg-background flex items-center justify-center p-8">
                <div className="w-full max-w-md">
                    <Card>
                        <CardHeader className="text-center">
                            <CardTitle className="text-2xl">Login</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {errorMessage && (
                                <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-center text-sm text-destructive">
                                    {errorMessage}
                                </p>
                            )}
                            <Button asChild className="w-full">
                                <a href={API_ENDPOINTS.LOGIN}>Sign in with SSO</a>
                            </Button>
                            {isForbidden && (
                                <Button asChild variant="outline" className="w-full">
                                    <a href="/api/auth/sso-logout">Switch account</a>
                                </Button>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </>
    );
};

export default Login;
