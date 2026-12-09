import { useEffect, useRef, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import {
  apiRequest,
  clearSession,
  getToken,
  hasUsableToken,
  isStudentPortalRole,
  isVendorPortalRole,
  saveSession,
} from "../lib/api";

export default function RequireVendorAuth({ children }) {
  const location = useLocation();
  const requestVersion = useRef(0);
  const [status, setStatus] = useState(() => hasUsableToken() ? "checking" : "signed-out");
  const [authAttempt, setAuthAttempt] = useState(0);

  useEffect(() => {
    if (!hasUsableToken()) clearSession();
  }, []);

  useEffect(() => {
    if (status !== "checking") return undefined;

    const controller = new AbortController();
    const version = ++requestVersion.current;
    const requestToken = getToken();

    apiRequest("/auth/me", { signal: controller.signal })
      .then(({ user }) => {
        if (version !== requestVersion.current || requestToken !== getToken()) return;

        if (!user) {
          setStatus("signed-out");
          return;
        }

        saveSession(requestToken, user, { notify: false });
        if (isVendorPortalRole(user.role)) {
          setStatus("authenticated");
        } else if (isStudentPortalRole(user.role)) {
          setStatus("student");
        } else {
          setStatus("unauthorized");
        }
      })
      .catch((error) => {
        if (version !== requestVersion.current || error.name === "AbortError") return;
        if (requestToken !== getToken()) {
          setStatus(hasUsableToken() ? "checking" : "signed-out");
          return;
        }

        if (error.status === 401 || error.status === 403) {
          setStatus("signed-out");
        } else {
          setStatus("unavailable");
        }
      });

    return () => controller.abort();
  }, [status, authAttempt]);

  useEffect(() => {
    const refreshSession = () => {
      requestVersion.current += 1;
      if (hasUsableToken()) {
        setStatus("checking");
        setAuthAttempt((attempt) => attempt + 1);
      } else {
        if (getToken()) clearSession();
        setStatus("signed-out");
      }
    };
    const handleStorage = (event) => {
      if (!event.key || ["kampuslyToken", "kampuslyProfile", "kampuslyUser"].includes(event.key)) {
        refreshSession();
      }
    };

    window.addEventListener("kampusly:session-expired", refreshSession);
    window.addEventListener("kampusly:session-updated", refreshSession);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener("kampusly:session-expired", refreshSession);
      window.removeEventListener("kampusly:session-updated", refreshSession);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  if (status === "checking") {
    return (
      <main className="not-found-page" role="status" aria-live="polite">
        <div className="not-found-card">
          <span className="not-found-code">KAMPUSLY</span>
          <h1>Verifying your account</h1>
          <p>Please wait while we confirm your access.</p>
        </div>
      </main>
    );
  }
  if (status === "signed-out") return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (status === "student") return <Navigate to="/student/dashboard" replace />;
  if (status === "unauthorized") return <Navigate to="/" replace />;
  if (status === "unavailable") {
    return (
      <main className="not-found-page">
        <div className="not-found-card">
          <span className="not-found-code">AUTH</span>
          <h1>We can't verify your session</h1>
          <p>Please check your connection and try again.</p>
          <button type="button" className="button button-primary" onClick={() => {
            setStatus("checking");
            setAuthAttempt((attempt) => attempt + 1);
          }}>Try again</button>
        </div>
      </main>
    );
  }
  return children;
}
