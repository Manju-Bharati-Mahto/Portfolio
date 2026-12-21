import { createDemo } from "../session";
import { DemoFrame, type DemoProps, type Theme } from "../kit";
import CxApp from "./cx/App";
import { useCx } from "./cx/store";
import SeoApp from "./seo/App";
import Login from "./seo/Login";
import { useSeo } from "./seo/store";
import Site, { SiteFooter, isSitePage } from "./site/Site";

const useSession = createDemo(() => ({}));
const theme: Theme = { accent: "#6d28d9", soft: "#eff6ff", page: "#f8fafc", surface: "#ffffff", ink: "#0f172a", muted: "#5b6779", line: "#e2e8f0", nav: "#ffffff", navInk: "#475569", navOn: "#eff6ff", navOnInk: "#6d28d9", radius: "8px" };

/** One sign-in, two workspaces. The address decides which one shows, as in the real app: everything under /cx is CX. */
export default function NerveSeo(props: DemoProps) {
  const site = isSitePage(props.path);
  const cx = props.path === "/cx" || props.path.startsWith("/cx/") || props.path.startsWith("/cx?");
  return (
    <DemoFrame {...props} demo="nerveseo" use={useSession} also={[useSeo, useCx]} theme={theme} ownToasts login={(form) => (site ? <Site path={props.path} go={props.go} /> : <Login form={form} footer={<SiteFooter go={props.go} />} />)}>
      {(account, signOut) => (site ? <Site path={props.path} go={props.go} home={account.start} /> : cx ? <CxApp {...props} account={account} signOut={signOut} /> : <SeoApp {...props} account={account} signOut={signOut} />)}
    </DemoFrame>
  );
}
