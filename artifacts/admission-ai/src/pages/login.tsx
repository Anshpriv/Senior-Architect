import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useLogin } from "@workspace/api-client-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useLocation } from "wouter";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { useEffect } from "react";

const loginSchema = z.object({
  email: z.string().email({ message: "Please enter a valid email address" }),
  password: z.string().min(1, { message: "Password is required" }),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function Login() {
  const login = useLogin();
  const [, setLocation] = useLocation();
  const { isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    if (isAuthenticated) {
      setLocation('/');
    }
  }, [isAuthenticated, setLocation]);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = (data: LoginFormValues) => {
    login.mutate({ data }, {
      onSuccess: () => {
        toast.success("Successfully logged in");
        setLocation("/");
      },
      onError: () => {
        toast.error("Invalid credentials. Please try again.");
      }
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="h-8 w-8 rounded-full border-4 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  if (isAuthenticated) {
    return null; // useEffect will redirect
  }

  return (
    <div className="flex min-h-screen w-full">
      {/* Left Panel - Hero */}
      <div className="hidden lg:flex w-1/2 bg-sidebar relative flex-col justify-between overflow-hidden">
        {/* Abstract Background Design */}
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_var(--tw-gradient-stops))] from-primary/20 via-sidebar to-sidebar"></div>
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-primary/10 rounded-full blur-[100px] transform translate-x-1/3 -translate-y-1/3"></div>
          <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-primary/5 rounded-full blur-[120px] transform -translate-x-1/4 translate-y-1/4"></div>
        </div>

        <div className="relative z-10 p-12">
          <div className="flex items-center gap-3">
            <div className="bg-primary h-10 w-10 rounded-lg flex items-center justify-center shadow-lg shadow-primary/20">
              <span className="text-primary-foreground font-bold text-xl font-mono">A</span>
            </div>
            <span className="font-bold text-2xl tracking-tight text-white">AdmissionAI</span>
            <span className="text-primary/80 font-medium ml-1">ERP</span>
          </div>
        </div>

        <div className="relative z-10 p-12 pb-24 max-w-2xl">
          <h1 className="text-4xl lg:text-5xl font-bold text-white mb-6 leading-tight tracking-tight">
            Automate document processing with surgical precision.
          </h1>
          <p className="text-lg text-sidebar-foreground/70 leading-relaxed mb-8">
            The enterprise-grade platform built specifically for university admissions.
            Upload documents, let AI extract the data, and verify with confidence.
          </p>
          <div className="flex items-center gap-6">
            <div className="flex -space-x-3">
              <div className="w-10 h-10 rounded-full border-2 border-sidebar bg-slate-800 flex items-center justify-center text-xs font-medium text-white shadow-sm">JS</div>
              <div className="w-10 h-10 rounded-full border-2 border-sidebar bg-slate-700 flex items-center justify-center text-xs font-medium text-white shadow-sm">AM</div>
              <div className="w-10 h-10 rounded-full border-2 border-sidebar bg-slate-600 flex items-center justify-center text-xs font-medium text-white shadow-sm">PR</div>
            </div>
            <p className="text-sm font-medium text-sidebar-foreground/60">
              Trusted by <span className="text-white">100+</span> admission officers
            </p>
          </div>
        </div>
      </div>

      {/* Right Panel - Form */}
      <div className="flex-1 flex flex-col justify-center px-8 sm:px-12 lg:px-24 bg-background">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8">
            <h2 className="text-3xl font-bold tracking-tight text-foreground mb-2">Welcome back</h2>
            <p className="text-muted-foreground text-sm">Enter your credentials to access the platform</p>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground">Email Address</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="name@university.edu"
                        className="h-11 bg-card"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <div className="flex items-center justify-between">
                      <FormLabel className="text-foreground">Password</FormLabel>
                      <a href="#" className="text-xs text-primary hover:underline font-medium">
                        Forgot password?
                      </a>
                    </div>
                    <FormControl>
                      <Input
                        type="password"
                        placeholder="••••••••"
                        className="h-11 bg-card"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button
                type="submit"
                className="w-full h-11 text-base font-medium transition-all shadow-md"
                disabled={login.isPending}
              >
                {login.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Authenticating...
                  </>
                ) : (
                  "Sign In"
                )}
              </Button>
            </form>
          </Form>

          <div className="mt-8 text-center">
            <p className="text-xs text-muted-foreground">
              By signing in, you agree to the institution's strict data privacy and acceptable use policies.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
