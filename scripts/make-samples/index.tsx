// Writes the documents for the 8 sample submissions (PLAN.md section 10).
// Run with: npm run samples
// All people, companies and addresses are fictional.
import { mkdirSync, writeFileSync } from "node:fs";
import { type DocumentProps, renderToBuffer } from "@react-pdf/renderer";
import type { Workbook } from "exceljs";
import type { ReactElement } from "react";
import { CarrowLetter } from "./carrow";
import { HaldenApplication } from "./halden";
import { FennimoreLossLetter, NorthmoorLossRun } from "./loss-runs";
import { PikeSummary } from "./pike-and-lowe";
import { carrowSchedule, haldenSchedule, pikeSchedule } from "./spreadsheets";

const halden = "Nora Whitlock <nora.whitlock@haldenbrokerage.example>";
const carrow = "Simon Achterberg <s.achterberg@carrowpartners.example>";
const pike = "Gareth Pike <gareth@pikeandlowe.example>";

type Attachments = Record<string, ReactElement | Workbook>;

async function sample(folder: string, from: string, subject: string, body: string, files: Attachments) {
  const path = `samples/${folder}`;
  mkdirSync(path, { recursive: true });
  writeFileSync(`${path}/email.txt`, `From: ${from}\nSubject: ${subject}\n\n${body.trim()}\n`);
  for (const [name, file] of Object.entries(files)) {
    const data =
      "xlsx" in file
        ? Buffer.from(await file.xlsx.writeBuffer())
        : await renderToBuffer(file as ReactElement<DocumentProps>);
    writeFileSync(`${path}/${name}`, data);
  }
  console.log(path);
}

await sample(
  "01-delmar-print-works",
  halden,
  "New submission: Delmar Print Works, March 1 start",
  `
Hello,

Please find attached a new property submission for Delmar Print Works, a commercial printer with three plants in Ohio. They would like cover from March 1.

The application and the schedule of locations are attached. There is one water damage claim in the last five years, shown in part 2 of the application.

We would like terms by the end of January if possible.

Kind regards,
Nora Whitlock
Halden Brokerage
`,
  {
    "Delmar_Application.pdf": (
      <HaldenApplication
        insured="Delmar Print Works"
        contact="Joan Delmar, Owner"
        mailing="418 Hollis Avenue, Dayton, Ohio"
        business="Commercial printing and book binding"
        yearsInBusiness="31"
        employees="164"
        start="03/01/2027"
        end="03/01/2028"
        value="$18,400,000"
        locations="3, see the attached schedule of locations"
        losses={[["02/11/2024", "Water damage", "Burst pipe in the paper store, Toledo", "$38,500", "Closed"]]}
        lossNote="No other losses in the period."
        remarks="All three plants are owned by the applicant. The pipework in Toledo was replaced after the 2024 loss."
        signed="Joan Delmar"
      />
    ),
    "Delmar_Schedule_of_Locations.xlsx": haldenSchedule("Delmar Print Works", [
      [1, "418 Hollis Avenue", "Dayton", "OH", "Printing plant", "Masonry", 1998, 2015, 2018, "Yes", 7_200_000],
      [2, "77 Quarry Lane", "Toledo", "OH", "Printing plant", "Steel", 2006, "Original", "Original", "Yes", 6_100_000],
      [3, "1306 Tanner Street", "Akron", "OH", "Book bindery", "Masonry", 1979, 2012, 2016, "Yes", 5_100_000],
    ]),
  },
);

await sample(
  "02-tolland-furniture",
  carrow,
  "Tolland Furniture - property submission",
  `
Dear team,

I am pleased to send you Tolland Furniture, a family furniture maker in Indiana. Our letter and the current insurer's loss run are attached.

Everything you need should be there, but call me if not.

Best wishes,
Simon Achterberg
`,
  {
    "Tolland Furniture submission.pdf": (
      <CarrowLetter
        subject="Tolland Furniture: request for property terms from April 15, 2027"
        paragraphs={[
          "We are writing on behalf of Tolland Furniture, which has made and sold wooden furniture in Indiana since 1984. The business employs 58 people across two owned sites.",
          "The insured would like property cover to begin on April 15, 2027, when the current policy ends. The total insured value is $8,200,000. The two locations are set out on the next page.",
          "The Fort Wayne workshop has dust extraction on every machine, and finishing is done in a separate spray room. Both sites have sprinklers throughout.",
          "The current insurer has confirmed the claims position in the attached loss run.",
        ]}
        schedule={{
          title: "Tolland Furniture: locations",
          widths: [30, 13, 12, 9, 17, 19],
          head: ["Address", "Use", "Building", "Built", "Wiring / roof updated", "Insured value"],
          rows: [
            ["905 Weller Road, Fort Wayne, Indiana", "Workshop", "Masonry", "2001", "2019 / 2019", "$4,300,000"],
            ["3320 Prairie Bend Drive, Muncie, Indiana", "Showroom", "Steel", "2011", "No / No", "$3,900,000"],
          ],
          note: "Both buildings are fully sprinklered. Values cover buildings, contents and stock.",
        }}
      />
    ),
    "Tolland loss run.pdf": (
      <NorthmoorLossRun
        insured="Tolland Furniture"
        policy="NM-4471-208"
        period="December 15, 2021 to December 15, 2026"
        rows={[]}
        summary="No claims reported in this period."
      />
    ),
  },
);

await sample(
  "03-kessler-machine-shop",
  pike,
  "Kessler Machine Shop / 2-15 eff",
  `
Hi,

Kessler Machine Shop attached. Three Michigan locations, precision metal parts. Summary plus SOV with losses on the second tab.

Need numbers by mid January.

Thanks
Gareth
`,
  {
    "Kessler summary.pdf": (
      <PikeSummary
        reference="PL-2209"
        insured="Kessler Machine Shop"
        lines={[
          ["INSURED", "Kessler Machine Shop"],
          ["OPERATIONS", "Machine shop making precision metal parts"],
          ["EFFECTIVE", "February 15, 2027"],
          ["TOTAL VALUES", "$9,600,000"],
          ["LOCATIONS", "3 (SOV attached)"],
          ["LOSSES", "See second tab of SOV"],
          ["CURRENT INSURER", "Fennimore Casualty"],
        ]}
        notes="Long-standing client. Third location added in 2025 when they took over the Flint finishing work."
      />
    ),
    "Kessler SOV.xlsx": pikeSchedule(
      [
        [1, "2100 Foundry Way", "Grand Rapids", "MI", 4_800_000, 1996, "Steel", "Y", "Machine shop", 2014, 2017],
        [2, "58 Marlin Court", "Lansing", "MI", 3_100_000, 2004, "Masonry", "Y", "Assembly", "Orig", "Orig"],
        [3, "731 Copper Street", "Flint", "MI", 2_500_000, 2009, "Fire-resistive", "Y", "Metal finishing", "Orig", "Orig"],
      ],
      [[new Date("2023-08-17"), "Delivery truck hit loading door, Grand Rapids", 12_400, "Closed"]],
    ),
  },
);

await sample(
  "04-benning-hotels",
  carrow,
  "Benning Hotels - four properties in Pennsylvania",
  `
Dear team,

Attached is our submission for Benning Hotels, who own and run four hotels in Pennsylvania. I have included a letter, the property schedule and the loss run.

I know hotels may need a closer look at your end, so I have sent this early. The start date is May 1, 2027.

Best wishes,
Simon Achterberg
`,
  {
    "Benning Hotels submission.pdf": (
      <CarrowLetter
        subject="Benning Hotels: request for property terms from May 1, 2027"
        paragraphs={[
          "We act for Benning Hotels, which owns and operates four full-service hotels in Pennsylvania. The group has been in the same family since 1971.",
          "Property cover is requested from May 1, 2027. The total insured value is $32,000,000 across the four hotels. The attached spreadsheet gives the details of each property.",
          "All four hotels have sprinklers, monitored fire alarms and overnight staff. Three have restaurants with commercial kitchens, and each kitchen has its own extinguishing system.",
          "One small claim has been reported in the last five years, as shown in the attached loss run.",
        ]}
      />
    ),
    "Benning property schedule.xlsx": carrowSchedule("Benning Hotels, property schedule", [
      ["Hotel", "Benning Lakefront", "Benning Grand", "Benning Riverside", "Benning Valley"],
      ["Street", "15 Harbor View Road", "240 Lackawanna Place", "88 Front Bridge Street", "1702 Orchard Hill Road"],
      ["City", "Erie", "Scranton", "Harrisburg", "Allentown"],
      ["State", "PA", "PA", "PA", "PA"],
      ["Use", "Hotel", "Hotel", "Hotel", "Hotel"],
      ["Building type", "Fire-resistive", "Masonry", "Fire-resistive", "Masonry"],
      ["Year built", 2003, 1994, 2010, 1999],
      ["Wiring updated", "No", 2016, "No", 2020],
      ["Roof updated", 2021, 2016, "No", 2018],
      ["Sprinklers", "Yes", "Yes", "Yes", "Yes"],
      ["Rooms", 142, 128, 104, 96],
      ["Insured value", 9_500_000, 8_200_000, 7_400_000, 6_900_000],
    ]),
    "Benning loss run.pdf": (
      <NorthmoorLossRun
        insured="Benning Hotels"
        policy="NM-3860-117"
        period="December 15, 2021 to December 15, 2026"
        rows={[["C-88213", "06/03/2025", "Kitchen smoke damage, Scranton", "$21,900", "Closed"]]}
        summary="1 claim reported in this period."
      />
    ),
  },
);

await sample(
  "05-orrin-cold-storage",
  halden,
  "New submission: Orrin Cold Storage, single location in Illinois",
  `
Hello,

Attached is a submission for Orrin Cold Storage, who run a refrigerated warehouse in Joliet, Illinois. It is a single location, so all of the building details are on the application.

A letter from the current insurer confirms the claims history. The proposed start date is March 15.

Kind regards,
Nora Whitlock
Halden Brokerage
`,
  {
    "Orrin_Application.pdf": (
      <HaldenApplication
        insured="Orrin Cold Storage"
        contact="Victor Orrin, Managing Director"
        mailing="4900 Rail Spur Road, Joliet, Illinois"
        business="Refrigerated warehousing for food distributors"
        yearsInBusiness="22"
        employees="37"
        start="03/15/2027"
        end="03/15/2028"
        value="$7,500,000"
        locations="1, details below"
        building={[
          ["Building address", "4900 Rail Spur Road"],
          ["City and state", "Joliet, Illinois"],
          ["Use of building", "Refrigerated warehouse"],
          ["Building type", "Steel"],
          ["Year built", "2004"],
          ["Wiring last updated", "2019"],
          ["Roof last updated", "2021"],
          ["Sprinklers", "None"],
          ["Floor area", "86,000 square feet"],
          ["Building and contents value", "$7,500,000"],
        ]}
        losses={[]}
        lossNote="None. See the attached letter from the current insurer."
        remarks="The building is divided into four cold rooms. Temperature alarms are monitored day and night. Ammonia systems are inspected every quarter."
        signed="Victor Orrin"
      />
    ),
    "Orrin_Claims_Letter.pdf": (
      <FennimoreLossLetter
        insured="Orrin Cold Storage"
        policy="FC-20-55817"
        body="We confirm that no claims have been made under this policy, or under any earlier policy we issued to this policyholder, in the five years to the date of this letter."
      />
    ),
  },
);

await sample(
  "06-ridgeway-foods",
  halden,
  "New submission: Ridgeway Foods",
  `
Hello,

Please see attached for Ridgeway Foods, a food processor with two sites in Ohio. The application, schedule of locations and loss run are all included.

They are looking to start on April 1.

Kind regards,
Nora Whitlock
Halden Brokerage
`,
  {
    "Ridgeway_Application.pdf": (
      <HaldenApplication
        insured="Ridgeway Foods"
        contact="Anita Ridgeway, Finance Director"
        mailing="610 Millrace Road, Mansfield, Ohio"
        business="Food processing: sauces, soups and prepared meals"
        yearsInBusiness="18"
        employees="92"
        start="04/01/2027"
        end="04/01/2028"
        value="$6,800,000"
        locations="2, see the attached schedule of locations"
        losses={[]}
        lossNote="None. Loss run attached."
        remarks="Cooking takes place in Mansfield only. The Lima site was bought in 2024 and packs finished goods."
        signed="Anita Ridgeway"
      />
    ),
    "Ridgeway_Schedule_of_Locations.xlsx": haldenSchedule("Ridgeway Foods", [
      [1, "610 Millrace Road", "Mansfield", "OH", "Food processing plant", "Masonry", 2002, 2018, 2020, "Yes", 4_100_000],
      [2, "27 Depot Street", "Lima", "OH", "Packing plant", "Steel", null, 2017, 2017, "Yes", 2_700_000],
    ]),
    "Ridgeway_Loss_Run.pdf": (
      <NorthmoorLossRun
        insured="Ridgeway Foods"
        policy="NM-5102-664"
        period="December 15, 2021 to December 15, 2026"
        rows={[]}
        summary="No claims reported in this period."
      />
    ),
  },
);

await sample(
  "07-marlow-distribution",
  pike,
  "Marlow Distribution / 2 whses OH / 2-1 eff",
  `
Hi,

Marlow Distribution attached, two sprinklered warehouses in Ohio. General goods, nothing hazardous.

Feb 1 start so this one is a bit urgent.

Thanks
Gareth
`,
  {
    "Marlow summary.pdf": (
      <PikeSummary
        reference="PL-2214"
        insured="Marlow Distribution"
        lines={[
          ["INSURED", "Marlow Distribution"],
          ["OPERATIONS", "Warehousing and distribution of household goods"],
          ["EFFECTIVE", "February 1, 2027"],
          ["TOTAL VALUES", "$9,300,000"],
          ["LOCATIONS", "2 (SOV attached)"],
          ["LOSSES", "Loss runs to follow"],
          ["CURRENT INSURER", "Northmoor Mutual"],
        ]}
        notes="Racked storage up to 24 feet. No flammable liquids. Both buildings have full sprinkler systems, tested in October."
      />
    ),
    "Marlow SOV.xlsx": pikeSchedule([
      [1, "3800 Commerce Loop", "Columbus", "OH", 5_600_000, 2015, "Steel", "Y", "Warehouse", "Orig", "Orig"],
      [2, "1450 Tiffin Bend Road", "Findlay", "OH", 3_700_000, 1999, "Masonry", "Y", "Warehouse", 2013, 2019],
    ]),
  },
);

await sample(
  "08-delmar-print-works-llc",
  pike,
  "Delmar Print Works LLC / 3-1 eff",
  `
Hi,

New one for you: Delmar Print Works LLC, commercial printer, three Ohio plants. All on one PDF this time, values on page 2.

March 1 start.

Thanks
Gareth
`,
  {
    "Delmar Print Works LLC summary.pdf": (
      <PikeSummary
        reference="PL-2217"
        insured="Delmar Print Works LLC"
        lines={[
          ["INSURED", "Delmar Print Works LLC"],
          ["OPERATIONS", "Commercial printer"],
          ["EFFECTIVE", "March 1, 2027"],
          ["TOTAL VALUES", "$18,400,000"],
          ["LOCATIONS", "3 (see page 2)"],
          ["LOSSES", "1 in 5 years: water damage, February 11, 2024, $38,500 paid"],
          ["CURRENT INSURER", "Northmoor Mutual"],
        ]}
        notes="Family business, over 30 years trading. Owner asked us to look at the market this year."
        statement={{
          widths: [4, 29, 13, 12, 8, 10, 9, 15],
          head: ["#", "Location", "Occupancy", "Const", "Yr Blt", "Wiring / roof", "Spklr", "TIV"],
          rows: [
            ["1", "418 Hollis Ave, Dayton OH", "Printing", "Masonry", "1998", "2015 / 2018", "Y", "$7,200,000"],
            ["2", "77 Quarry Ln, Toledo OH", "Printing", "Steel", "2006", "No / No", "Y", "$6,100,000"],
            ["3", "1306 Tanner St, Akron OH", "Bindery", "Masonry", "1979", "2012 / 2016", "Y", "$5,100,000"],
          ],
        }}
      />
    ),
  },
);
