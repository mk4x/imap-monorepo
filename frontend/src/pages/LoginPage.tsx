import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { authService } from "../api/services/authService";
import type { LoginRequest } from "../api/types/auth";
import { authStorage } from "../api/authStorage";

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation() as {
    state?: { from?: { pathname: string } };
  };
  const from = location.state?.from?.pathname ?? "/";

  const [fieldData, setFieldData] = useState<LoginRequest>({
    username: "",
    password: "",
  });

  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFieldData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.SubmitEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const tokenPair = await authService.login(fieldData);

      authStorage.set(tokenPair.access, tokenPair.refresh);

      navigate(from, { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-xl border border-gray-200 rounded-lg bg-white p-6 shadow-sm">
        <h1 className="mb-4 text-lg font-bold">Log in</h1>

        <form onSubmit={handleSubmit}>
          {error && <div className="mb-2 text-sm text-red-600">{error}</div>}

          <div>
            <label htmlFor="username">Username</label>
            <input
              className="border m-2"
              type="text"
              id="username"
              name="username"
              value={fieldData.username}
              onChange={handleChange}
              required
            />
          </div>

          <div>
            <label htmlFor="password">Password</label>
            <input
              className="border m-2"
              type="password"
              id="password"
              name="password"
              value={fieldData.password}
              onChange={handleChange}
              required
            />
          </div>

          <button
            className="border w-full sm:w-auto sm:min-w-sm mt-2 py-2 rounded"
            type="submit"
            disabled={isLoading}
          >
            {isLoading ? "Logging in..." : "Login"}
          </button>
        </form>
      </div>
    </div>
  );
}
