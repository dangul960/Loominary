import * as ort from "./ort.wasm.bundle.min.mjs";
ort.env.wasm.numThreads = 1;
ort.env.logLevel = "error";
let session;
self.onmessage = async ({ data }) => {
  try {
    session ??= await ort.InferenceSession.create(
      new URL("./u2netp.onnx", import.meta.url).href,
      { executionProviders: ["wasm"], graphOptimizationLevel: "all" },
    );
    const n = 320 ** 2,
      x = new Float32Array(n * 3);
    let peak = 1;
    for (let j = 0; j < n; j++)
      peak = Math.max(peak, ...data.subarray(j * 4, j * 4 + 3));
    for (let c = 0; c < 3; c++)
      for (let j = 0; j < n; j++)
        x[n * c + j] =
          (data[j * 4 + c] / peak - [0.485, 0.456, 0.406][c]) /
          [0.229, 0.224, 0.225][c];
    const name = session.outputNames[0];
    const out = await session.run(
      {
        [session.inputNames[0]]: new ort.Tensor("float32", x, [1, 3, 320, 320]),
      },
      [name],
    );
    const mask = out[name].data.slice();
    self.postMessage({ mask }, [mask.buffer]);
  } catch (err) {
    self.postMessage({ error: String(err) });
  }
};
