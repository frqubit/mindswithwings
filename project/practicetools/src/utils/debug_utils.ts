export type DebugContent =
  string | null | undefined | DebugContent[] | { [key: string]: DebugContent };

export function debug_display(debug_content: DebugContent): string {
  return JSON.stringify(debug_content, null, 2);
}
