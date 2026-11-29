import fs from "fs";
import fsPromises from "fs/promises";
import path from "path";
import os from "os";

function main() {
  console.log(os.tmpdir());

  const directory = fs.mkdtemp(
    path.join(os.tmpdir(), "my-temp-dir-"),
    (err, directory) => {
      if (err) throw err;
      // console.log(directory);
      // Prints: /tmp/foo-itXde2 or C:\Users\...\AppData\Local\Temp\foo-itXde2

      const filename = path.join(directory, "my-temp-file.txt");

      console.log(filename);

      fs.writeFileSync(filename, "Hello, world!");
      fs.appendFileSync(filename, "\nThis is a temporary file.");

      const content = fs.readFileSync(filename, "utf-8");
      console.log(content);
    },
  );
}

main();

console.log(
  fs.readFileSync(
    "/var/folders/jt/0gt_q7996ng1pt8tcw767y880000gp/T/my-temp-dir-A3rCxW/my-temp-file.txt",
    "utf-8",
  ),
);
