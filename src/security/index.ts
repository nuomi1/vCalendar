import { defineCommand } from "@nuomi1/utils/citty";
import { runMain } from "citty";
import { z } from "zod";

import { generateCalendar } from "@/src/security/generate";
import type { InputDataInput } from "@/src/security/types";
import { fetchBondIPO, fetchREITsIPO, fetchStockIPO } from "@/src/security/utils";

const main = defineCommand({
  args: z.object({}),
  meta: {
    description: "A-Share IPO Calendar Generator",
    name: "vcalendar",
  },
  async run() {
    const stocks = await fetchStockIPO();
    const bonds = await fetchBondIPO();
    const reits = await fetchREITsIPO();

    const data: InputDataInput = {
      bonds,
      reits,
      stocks,
    };

    await generateCalendar(data);
  },
});

await runMain(main);
