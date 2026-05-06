import "dotenv/config";
import { loadConfig } from "../src/config.js";
import { fetchDom6Status } from "../src/dom6Status.js";
import { formatStatusMessage } from "../src/messages.js";

const config = loadConfig();
const status = await fetchDom6Status(config.dom6StatusUrl);
console.log(JSON.stringify(status, null, 2));
console.log();
console.log(formatStatusMessage("Parsed Dom6 status", status));
