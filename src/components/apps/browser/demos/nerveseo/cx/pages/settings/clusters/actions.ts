import { AppError, get, newId, nowIso, run } from "../../../data/common";
import { found, put, settle } from "../../../data/settings";
import { cleanCluster, colorFor, isHexColor, type ClusterInput } from "../../../model/admin/pure/settings";
import { LISTEN_SOURCES } from "../../../model/listening/sources";

const one = (id: string) => found(get().clusters.find((c) => c.id === id), "Cluster not found.");
export const saveClusterAction = (_brand: string, input: ClusterInput & { id?: string }) =>
  run(() => {
    const d = get(), r = cleanCluster(input, { channelIds: d.channels.map((c) => c.id), topicIds: d.topics.map((t) => t.id), sources: LISTEN_SOURCES });
    if (!r.ok) throw new AppError(r.error);
    const { name, channelIds, topicIds, sources, isDefault } = r.value;
    if (d.clusters.some((c) => c.id !== input.id && c.name.toLowerCase() === name.toLowerCase())) throw new AppError("A cluster with that name exists.");
    const old = d.clusters.find((c) => c.id === input.id), id = old?.id ?? newId();
    settle(old ? "cluster.update" : "cluster.create", name, (x) => ({
      ...x,
      // Only one cluster can be the one people land on
      clusters: put(isDefault ? x.clusters.map((c) => ({ ...c, isDefault: false })) : x.clusters, { color: r.value.color || colorFor(id), created_by: x.me, created_at: nowIso(), ...old, id, name, channelIds, topicIds, sources, isDefault }),
    }));
    return id;
  });
export const deleteClusterAction = (_brand: string, id: string) =>
  run(() => {
    settle("cluster.delete", one(id).name, (d) => ({ ...d, clusters: d.clusters.filter((c) => c.id !== id) }));
    return null;
  });
export const clusterColorAction = (_brand: string, id: string, color: string) =>
  run(() => {
    if (!isHexColor(color)) throw new AppError("Color must be a hex value like #3e63dd.");
    settle("cluster.color", one(id).name, (d) => ({ ...d, clusters: d.clusters.map((c) => (c.id === id ? { ...c, color } : c)) }));
    return null;
  });
