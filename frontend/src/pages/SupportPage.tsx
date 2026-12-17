import { useEffect, useState } from "react";
import { authStorage } from "../api/authStorage";

const SUPPORT_EMAIL_GUEST = "support@imap.com";
const SUPPORT_EMAIL_LOGGED_IN = "admin-support@imap.com";

function useIsLoggedIn(): boolean {
  const [loggedIn, setLoggedIn] = useState<boolean>(() =>
    authStorage.isLoggedIn(),
  );

  useEffect(() => {
    const unsubscribe = authStorage.subscribe(() =>
      setLoggedIn(authStorage.isLoggedIn()),
    );
    return unsubscribe;
  }, []);

  return loggedIn;
}

export default function SupportPage() {
  const isLoggedIn = useIsLoggedIn();
  const supportEmail = isLoggedIn
    ? SUPPORT_EMAIL_LOGGED_IN
    : SUPPORT_EMAIL_GUEST;

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.SubmitEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-lg border border-gray-200 rounded-lg p-6">
        <h1 className="text-2xl font-semibold mb-2">
          Contact Support (PLACEHOLDER, NOT FUNCTIONAL)
        </h1>
        <p className="text-gray-600 mb-6">
          Send us a message at{" "}
          <a
            href={`mailto:${supportEmail}`}
            className="text-blue-600 underline"
          >
            {supportEmail}
          </a>
        </p>

        {submitted ? (
          <p className="text-green-600">Your message has been sent.</p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full border border-gray-300 rounded-md px-3 py-2"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full border border-gray-300 rounded-md px-3 py-2"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Subject</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
                className="w-full border border-gray-300 rounded-md px-3 py-2"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Message</label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
                rows={5}
                className="w-full border border-gray-300 rounded-md px-3 py-2"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-blue-600 text-white rounded-md py-2 hover:bg-blue-700"
            >
              Send
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
