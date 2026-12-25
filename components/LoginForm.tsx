"use client";
import { useState } from "react";
import { useFormStatus } from "react-dom";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button className="login-btn" disabled={pending}>
      {pending ? "Brewing your dashboard…" : "Log in ☕"}
    </button>
  );
}

export default function LoginForm({ action, shake }: { action: (fd: FormData) => void; shake?: boolean }) {
  const [show, setShow] = useState(false);
  return (
    <form action={action} className={`login-form ${shake ? "shake" : ""}`}>
      <input name="email" type="email" placeholder="Email" autoComplete="email" required />
      <div className="field">
        <input name="password" type={show ? "text" : "password"} placeholder="Password" autoComplete="current-password" required />
        <button type="button" className="toggle" onClick={() => setShow(!show)} aria-label="Show or hide password">
          {show ? "Hide" : "Show"}
        </button>
      </div>
      <SubmitButton />
    </form>
  );
}
