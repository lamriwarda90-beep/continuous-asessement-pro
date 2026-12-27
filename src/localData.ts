export async function writeLocalItem(key: string, value: string): Promise<void> {
  localStorage.setItem(key, value);
}
