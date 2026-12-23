export interface LabEntry { id: string; grade?: number | number[]; unit?: string; name: string; lazy: string[] }
export function scriptsOf(html: string): string[];
export function catalogue(dir: string): LabEntry[];
export function lazyPage(dir: string): string;
