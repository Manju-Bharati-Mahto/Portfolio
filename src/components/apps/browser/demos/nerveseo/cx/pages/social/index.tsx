"use client";

import { useData } from "../../data/common";
import { listAccounts } from "../../data/social";
import { isNetwork } from "../../model/social-analytics/model";
import { Redirect, usePathname } from "../../shim/nav";
import BrandAnalyticsPage from "../analytics/brand/page";
import AccountAnalyticsPage from "../analytics/network-id/account-id/page";
import ComparePage from "../analytics/network-id/compare/page";
import NetworkPage from "../analytics/network-id/page";
import AnalyticsPage from "../analytics/page";

/** The overview, all networks side by side, one network, one account and the comparison. */
export default function SocialPages() {
  const d = useData(), [, , , network, sub] = usePathname().split("/");
  if (!network) return <AnalyticsPage />;
  if (network === "brand") return <BrandAnalyticsPage />;
  if (!isNetwork(network)) return <Redirect to="/cx/analytics" />;
  if (!sub) return <NetworkPage network={network} />;
  if (sub === "compare") return <ComparePage network={network} />;
  const account = listAccounts(d, network).find((a) => a.account_id === decodeURIComponent(sub));
  return account ? <AccountAnalyticsPage key={account.account_id} network={network} account={account} /> : <Redirect to={`/cx/analytics/${network}`} />;
}
