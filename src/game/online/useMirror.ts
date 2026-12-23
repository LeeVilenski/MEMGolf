import { useContext, useEffect, useRef } from "react";
import { ShowcaseContext } from "../showcase";
import { mirrors } from "./role";

/** Keep something that moves by itself in step between devices (see role.ts). `get` must return plain data. */
export function useMirror<T>(key: string, get: () => T, set: (v: T) => void) {
  const now = useRef({ get, set });
  now.current = { get, set };
  const showcase = useContext(ShowcaseContext);
  useEffect(() => {
    if (showcase) return;
    const m = { get: () => now.current.get(), set: (v: never) => now.current.set(v) };
    mirrors.set(key, m);
    return () => {
      if (mirrors.get(key) === m) mirrors.delete(key);
    };
  }, [key, showcase]);
}
