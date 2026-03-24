import { Button } from "@/components/ui/button";
import { Loader2, Zap } from "lucide-react";
import { useInternetIdentity } from "../hooks/useInternetIdentity";

export default function AuthPage() {
  const { login, isLoggingIn } = useInternetIdentity();

  return (
    <div className="h-full flex flex-col items-center justify-center page-bg px-6 fade-in">
      {/* Logo */}
      <div className="mb-8 flex flex-col items-center gap-3">
        <div
          className="w-24 h-24 rounded-3xl purple-gradient flex items-center justify-center shadow-purple-glow-lg"
          style={{ boxShadow: "0 0 60px oklch(0.55 0.22 290 / 0.4)" }}
        >
          <span className="font-display font-bold text-3xl text-white">
            R&B
          </span>
        </div>
        <div className="text-center">
          <h1 className="font-display font-bold text-3xl text-foreground">
            Rhythm & Blue
          </h1>
          <p className="text-muted-foreground text-sm tracking-widest uppercase mt-1">
            Learn. Dance. Repeat.
          </p>
        </div>
      </div>

      {/* Tagline */}
      <div className="glass-card rounded-2xl p-6 w-full max-w-sm mb-8 text-center">
        <Zap className="w-8 h-8 text-primary mx-auto mb-3" />
        <h2 className="text-foreground font-semibold text-lg mb-2">
          Welcome Back
        </h2>
        <p className="text-muted-foreground text-sm">
          Sign in with Internet Identity to access your dance studio portal.
        </p>
      </div>

      {/* Login Button */}
      <Button
        onClick={login}
        disabled={isLoggingIn}
        className="w-full max-w-sm h-14 text-base font-semibold rounded-2xl purple-gradient text-white border-0"
        style={{ boxShadow: "0 4px 24px oklch(0.55 0.22 290 / 0.4)" }}
      >
        {isLoggingIn ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin mr-2" /> Signing In...
          </>
        ) : (
          "Sign In with Internet Identity"
        )}
      </Button>

      <p className="text-muted-foreground text-xs mt-6 text-center max-w-xs">
        Secure, passwordless login powered by the Internet Computer.
      </p>
    </div>
  );
}
