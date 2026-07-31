import { writeFile } from "node:fs/promises";

const endpoint = "https://memos.ficor.net/api/v1/memos?pageSize=2";

async function main() {
  const response = await fetch(endpoint);
  if (!response.ok) {
    throw new Error(`Failed to fetch memos: HTTP ${response.status}`);
  }

  const data = await response.json();
  await writeFile("memos.json", `${JSON.stringify(data, null, 2)}\n`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
