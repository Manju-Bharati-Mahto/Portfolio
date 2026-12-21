"use client";

import { useRef, useState, type FormEvent } from "react";
import { demos } from "@/config/demos";
import { emailProps, passwordProps, type SignIn } from "../kit";
import { Footer, Header } from "./Header";
import { Icon, type IconName } from "./parts";
import { pretend } from "./store";

const [account] = demos.finclusion.accounts;
const features: [IconName, string][] = [["bars", "Track"], ["board", "Chart"], ["clock", "Budget"], ["up", "Grow"]];

export function Login({ form }: { form: SignIn }) {
  const [joining, setJoining] = useState(false);
  const signIn = useRef<HTMLFormElement>(null);
  const register = (e: FormEvent) => {
    e.preventDefault();
    setJoining(false);
    pretend("Accounts can't be created in this demo. Use the demo login instead.");
  };
  const fill = () => {
    form.setEmail(account.email);
    form.setPassword(account.password);
    setJoining(false);
  };
  const quick = () => {
    fill();
    // Once the filled-in fields are on screen
    setTimeout(() => signIn.current?.requestSubmit());
  };
  return (
    <div className="dark-theme custom-scrollbar flex min-h-0 flex-1 flex-col overflow-y-auto bg-black">
      <Header onCourses={() => pretend("Log in first to see the courses.")} onSignUp={() => setJoining(true)} />
      <main className="landing-main flex shrink-0 grow items-center justify-center p-4">
        <div className="landing-container">
          <div className="landing-left">
            <h1>Welcome to BudgetTracker</h1>
            <p>Take control of your finances with our powerful budgeting tool.</p>
            <div className="features-container">{features.map(([icon, name]) => <section key={name} className="feature"><div className="feature-icon"><Icon name={icon} className="h-8 w-8" /></div><h3 className="feature-title">{name}</h3></section>)}</div>
          </div>
          <div className="landing-right">
            <div className="auth-container">
              <div className="auth-tabs"><button className={joining ? "auth-tab" : "auth-tab active"} onClick={() => setJoining(false)}>Log In</button><button className={joining ? "auth-tab active" : "auth-tab"} onClick={() => setJoining(true)}>Register</button></div>
              {form.error && !joining && <div role="alert" className="auth-error">{form.error}</div>}
              {joining ? (
                <form key="join" onSubmit={register}>
                  {[["Full Name", "text", "Enter your full name"], ["Email", "email", "Enter your email"], ["Password", "password", "Enter your password"], ["Confirm Password", "password", "Confirm your password"]].map(([label, type, hint]) => <label key={label} className="form-group"><span>{label}</span><input type={type} placeholder={hint} autoComplete={type === "password" ? "new-password" : "off"} /></label>)}
                  <button type="submit" className="auth-button">Create Account</button>
                </form>
              ) : (
                <form key="in" ref={signIn} onSubmit={form.submit}>
                  <label className="form-group"><span>Email</span><input placeholder="Enter your email" {...emailProps(form)} /></label>
                  <label className="form-group"><span>Password</span><input placeholder="Enter your password" {...passwordProps(form)} /></label>
                  <button type="submit" className="auth-button">Log In</button>
                </form>
              )}
              <div className="demo-access">
                <p className="demo-text">For quick access:</p>
                <div className="demo-credentials"><div><span className="credential-label">Email:</span><span className="credential-value">{account.email}</span></div><div><span className="credential-label">Password:</span><span className="credential-value">{account.password}</span></div></div>
                <div className="demo-buttons"><button type="button" onClick={fill} className="demo-fill-button">Fill Credentials</button><button type="button" onClick={quick} className="demo-login-button">Quick Demo Login</button></div>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
