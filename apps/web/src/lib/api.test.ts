import { it, expect } from "vitest";
import { rp } from "./api";
it("uses rupiah with no cents", () => expect(rp(35000)).toBe("Rp35.000"));
