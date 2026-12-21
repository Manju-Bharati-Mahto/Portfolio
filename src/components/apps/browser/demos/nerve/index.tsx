import dynamic from "next/dynamic";
import { DemoFrame, type AppProps, type DemoProps, type Theme } from "../kit";
import Login from "./main/Login";
import { useMain } from "./main/store";
import { useMedia } from "./media/store";
import Landing from "./landing/Landing";
import Information, { informationPages } from "./landing/Information";

const theme: Theme = { accent: "#2563eb", soft: "#eff6ff", page: "#f8fafc", surface: "#ffffff", ink: "#0f172a", muted: "#5b6779", line: "#e2e8f0", nav: "#ffffff", navInk: "#475569", navOn: "#eff6ff", navOnInk: "#2563eb", radius: "8px" };

const loading = () => <p role="status" className="grid flex-1 place-items-center text-[13px] text-[var(--muted)]">Opening your workspace...</p>;
/** Each department downloads only when someone signs in to it. The first matching address wins. */
const Department = dynamic(() => import("./Department"), { loading });
const workspaces: [start: string, app: React.ComponentType<AppProps>][] = [
  ["/branding", Department],
  ["/content", Department],
  ["/media", dynamic(() => import("./media/App"), { loading })],
  ["/", dynamic(() => import("./main/App"), { loading })],
];

/** The public site first, then one sign-in for every department, as in the real Nerve. */
export default function Nerve(props: DemoProps) {
  const page = props.path.split(/[?#]/)[0];
  return (
    <DemoFrame
      {...props} demo="nerve" use={useMain} also={[useMedia]} theme={theme} ownToasts
      login={(form) => (page === "/" ? <Landing {...props} /> : page in informationPages ? <Information key={page} {...props} page={page as keyof typeof informationPages} /> : <Login form={form} />)}
    >
      {(account, signOut) => {
        const App = workspaces.find(([start]) => account.start.startsWith(start))![1];
        return <App {...props} account={account} signOut={signOut} />;
      }}
    </DemoFrame>
  );
}
