//@ts-nocheck
//@ts-nocheck
import { z } from "zod";
import { Button } from "../components/ui/new-button";
import { Card, CardContent } from "../components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../components/ui/form";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Input, Password } from "../components/ui/new-input";
import { toast } from "sonner"; // ← ADD THIS
import { Link, useNavigate } from "react-router-dom";
import { SERVER_URL } from "../utils/constants";
import axios from "axios";
import { store } from "../features/store";
import { setTokenExpired } from "../features/reducers/authReducers/authSlice";
import { encryptData } from "../utils/encrypt-utils";
import dashImage from "../assets/dash_image.png";

const loginSchema = z.object({
  username: z.string().min(2, "Username must be at least 2 characters"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  rememberMe: z.boolean(),
});

const LoginPage = () => {
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const redirectTo = localStorage.getItem("redirectAfterLogin") || "/dashboard";

  useEffect(() => {
    window.history.pushState(null, "", window.location.href);
    window.onpopstate = function () {
      window.history.go(1);
    };
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("token");
  }, [navigate]);

  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
      rememberMe: false,
    },
  });

  async function onSubmit(data: z.infer<typeof loginSchema>) {
    setIsLoading(true);

    try {
      const response = await axios.post(
        `${SERVER_URL}/auth/login?username=${encodeURIComponent(
          data.username
        )}&password=${encodeURIComponent(data.password)}`
      );

      if (response.status === 200) {
        const data = response.data;
        localStorage.setItem("user", encryptData(data.user));
        localStorage.setItem("token", data.token);
        localStorage.setItem("unEncryptedUser", JSON.stringify(data.user));

        // ✅ SUCCESS TOAST - GREEN WITH CHECKMARK
        toast.success("Login successful! Welcome back.", {
          duration: 1000,
          position: "top-right",
        });

        store.dispatch(setTokenExpired(false));
        localStorage.removeItem("redirectAfterLogin");
        window.history.replaceState(null, "", window.location.href);
        navigate(redirectTo, { replace: true });

        window.history.pushState(null, "", redirectTo);
        window.addEventListener("popstate", handleBackButton);
      }
    } catch (error) {
      const status =
        (axios.isAxiosError(error) && error.response?.status) || null;

      if (status === 401) {
        
        // ❌ ERROR TOAST - RED WITH X
        toast.error("Invalid username or password. Please try again.", {
          duration: 5000,
          position: "top-right",
        });
      } else {
        // ❌ ERROR TOAST - RED WITH X
        toast.error("An error occurred during login. Please try again.", {
          duration: 5000,
          position: "top-right",
        });
      }
    } finally {
      setIsLoading(false);
    }
  }

  const handleBackButton = (event) => {
    event.preventDefault();
    setTimeout(() => {
      window.location.href = "";
    }, 100);
  };

  return (
    <div className="w-full flex flex-col md:flex-row justify-center items-center min-h-screen gap-12 px-10 md:px-20 py-5 bg-gradient-to-b from-primary-vividBlueBg to-background overflow-auto">
      <div className="md:flex-1 flex flex-col justify-center items-center">
        <h1 className="font-sans text-left text-3xl lg:text-5xl text-neutral-darkCharcoal leading-tight lg:leading-[1.2] mb-4 max-w-5xl mx-auto">
          <span className="bg-gradient-to-r from-[#2563eb] to-[#7c3aed] bg-clip-text text-transparent">
            Welcome To Technical Portal
          </span>
        </h1>
        <p className="mt-2 text-left text-neutral-darkCharcoal">
          Secure access for system administrators, developers, and technical support teams. 
          Monitor system health, manage configurations, and troubleshoot with enterprise-grade tools.
        </p>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-6 w-full mt-6"
          >
            <FormField
              control={form.control}
              name="username"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Username</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="tech.support"
                      type="text"
                      autoComplete="username"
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
                  <FormLabel>Password</FormLabel>
                  <Password
                    value={field.value}
                    onChange={field.onChange}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                  />
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button
              type="submit"
              className="w-full bg-gradient-to-r from-[#2563eb] to-[#7c3aed] text-white hover:opacity-90 transition-opacity"
              loading={isLoading}
              disabled={isLoading}
            >
              Access Technical Dashboard
            </Button>

            {/* Back to module selection */}
            <div className="text-center mt-4">
              <Button
                type="button"
                variant="link"
                onClick={() => navigate('/')}
                className="text-sm text-gray-500 hover:text-gray-700"
              >
                ← Back to module selection
              </Button>
            </div>
          </form>
        </Form>
      </div>
      <div className="md:flex-1">
        <div className="bg-neutral-softWhite shadow-navShadow hidden md:block p-6 rounded-lg border border-neutral-lightGray">
          <span className="text-xs font-semibold text-destructive bg-red-100 px-3 py-1 rounded-full">
            WHAT'S NEW
          </span>
          <div className="border relative overflow-hidden rounded-md mt-6">
            <img
              src={dashImage}
              className="rounded-lg relative z-10 w-full h-auto"
              alt={"alt"}
            />
          </div>
          <p className="mt-4 text-neutral-darkCharcoal">
            GIBS Enterprise is now live! Experience seamless operations with
            enterprise-grade HR, intelligent insurance management, and smart
            proposals
          </p>
          <Link
            to="/"
            className="mt-4 inline-block text-primary-vividBlue font-semibold hover:underline"
          >
            Check Us Out →
          </Link>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;