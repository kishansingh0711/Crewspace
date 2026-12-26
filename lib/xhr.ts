/** fetch() cannot report upload progress, so uploads go through XMLHttpRequest. */
export function send(url: string, data: FormData, onProgress: (fraction: number) => void) {
  const xhr = new XMLHttpRequest();
  const done = new Promise<XMLHttpRequest>((resolve, reject) => {
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onload = () => resolve(xhr);
    xhr.onerror = () => reject(new Error("network"));
    xhr.onabort = () => reject(new Error("aborted"));
  });
  xhr.open("POST", url);
  xhr.send(data);
  return { done, cancel: () => xhr.abort() };
}
