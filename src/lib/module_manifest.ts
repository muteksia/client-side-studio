export default interface ModuleManifest {
  format_version: number;
  name: string;
  url: string | string[];
  html?: string | string[];
  css?: string | string[];
  js?: string | string[];
}
