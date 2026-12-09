import { useEffect, useRef, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import {
  apiRequest,
  clearSession,
  getToken,
  hasUsableToken,
  isStudentPortalRole,
  saveSession,
} from "../lib/api";

export default function RequireStudentAuth({ children }) {
  const location = useLocation();
  const requestVersion = useRef(0);
  const [status, setStatus] = useState(() => (
    hasUsableToken() ? "checking" : "signed-out"
  ));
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

        if (!user || !isStudentPortalRole(user.role)) {
          clearSession();
          setStatus("signed-out");
          return;
        }

        saveSession(requestToken, user, { notify: false });
        setStatus("authenticated");
      })
      .catch((error) => {
        if (version !== requestVersion.current || error.name === "AbortError") return;
        if (requestToken !== getToken()) {
          setStatus(hasUsableToken() ? "checking" : "signed-out");
          return;
        }

        if (error.status === 401 || error.status === 403) {
          clearSession();
          setStatus("signed-out");
          return;
        }

        setStatus("unavailable");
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

  if (status === "checking") return null;

  if (status === "unavailable") {
    return (
      <main className="not-found-page">
        <div className="not-found-card">
          <span className="not-found-code">AUTH</span>
          <h1>We can’t verify your session</h1>
          <p>Please check your connection and try again.</p>
          <button
            type="button"
            className="button button-primary"
            onClick={() => {
              if (hasUsableToken()) {
                setAuthAttempt((count) => count + 1);
                setStatus("checking");
              } else {
                setStatus("signed-out");
              }
            }}
          >
            Try again
          </button>
        </div>
      </main>
    );
  }

  if (status !== "authenticated") {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return children;
}
