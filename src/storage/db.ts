import { get, set, del, keys } from 'idb-keyval';
import type { Project } from '../types';

const PREFIX = 'roomix:project:';
const key = (id: string) => PREFIX + id;

export async function saveProject(p: Project): Promise<void> {
  await set(key(p.id), p);
}

export async function loadProject(id: string): Promise<Project | undefined> {
  return get<Project>(key(id));
}

export async function deleteProject(id: string): Promise<void> {
  await del(key(id));
}

export async function listProjects(): Promise<Project[]> {
  const ks = await keys();
  const projectKeys = ks.filter((k) => typeof k === 'string' && (k as string).startsWith(PREFIX)) as string[];
  const projects: Project[] = [];
  for (const k of projectKeys) {
    const p = await get<Project>(k);
    if (p) projects.push(p);
  }
  projects.sort((a, b) => b.updatedAt - a.updatedAt);
  return projects;
}
