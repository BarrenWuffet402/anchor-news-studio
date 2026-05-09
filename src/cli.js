export function parseArgs(argv = process.argv.slice(2)) {
  const args = {
    dryRun: false,
    poll: false,
    skipHeygen: false,
    skipSeedance: false
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];

    if (arg === "--dry-run") {
      args.dryRun = true;
    } else if (arg === "--poll") {
      args.poll = true;
    } else if (arg === "--skip-heygen") {
      args.skipHeygen = true;
    } else if (arg === "--skip-seedance") {
      args.skipSeedance = true;
    } else if (arg.startsWith("--")) {
      const key = toCamelCase(arg.slice(2));
      const next = argv[index + 1];
      if (!next || next.startsWith("--")) {
        args[key] = true;
      } else {
        args[key] = next;
        index += 1;
      }
    }
  }

  return args;
}

export function getPrompt(args) {
  return args.prompt || "Create a 30 second Anchor update summarizing an important customer signal, with concise executive narration and polished product b-roll.";
}

function toCamelCase(value) {
  return value.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
}
