import { log } from "console";
import path from "path";
import { URL } from "url";

const url = new URL("/user?keyword=Lan%20Anh&page=2", "http://localhost:3000");

console.log(url.hostname);
console.log(url.pathname);
console.log(url.searchParams.get("keyword"));
console.log(encodeURIComponent("Lan An>h"));
console.log(decodeURIComponent("/user?keyword=Lan%20Anh&page=2"));

/*
Lan Anh"> <image src="https://anc.xyz/abc" onerror="alert('Hello!')
<div class="...">

</div>
*/

// console.log(">>>", path.join(__dirname, "files.js"));
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
console.log(__dirname);
console.log(__filename);

const filename = path.join(__dirname, "abc", "files2.js");

console.log(filename);
console.log(path.basename(filename));
console.log(path.extname(filename));

console.log(path.resolve("data", "users.json"));
console.log(path.resolve("/Users/vuquocdung/", "/Users/Shared/", "users.json"));
