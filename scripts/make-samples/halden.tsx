import { Text, View } from "@react-pdf/renderer";
import { Pdf, Sheet, sheetStyles, Table } from "./pdf";

// Halden Brokerage sends a boxed application form.

const blue = "#1f3a5f";
const page = { fontFamily: "Helvetica", fontSize: 9.5 };

function Box({ label, value, width = 50 }: { label: string; value: string; width?: number }) {
  return (
    <View style={{ width: `${width}%`, border: `0.75 solid ${blue}`, padding: 5, minHeight: 34 }}>
      <Text style={{ fontSize: 6.5, color: blue, marginBottom: 3 }}>{label.toUpperCase()}</Text>
      <Text>{value}</Text>
    </View>
  );
}

function Header({ part }: { part: string }) {
  return (
    <View style={{ ...sheetStyles.between, borderBottom: `2 solid ${blue}`, paddingBottom: 8, marginBottom: 14 }}>
      <View>
        <Text style={{ fontFamily: "Helvetica-Bold", fontSize: 15, color: blue }}>Halden Brokerage</Text>
        <Text style={{ fontSize: 8, marginTop: 3 }}>40 Lantern Square, Columbus, Ohio | 614-555-0142</Text>
      </View>
      <View style={{ alignItems: "flex-end" }}>
        <Text style={{ fontFamily: "Helvetica-Bold", fontSize: 11 }}>Commercial Property Application</Text>
        <Text style={{ fontSize: 8, marginTop: 3 }}>{part}</Text>
      </View>
    </View>
  );
}

const Title = ({ children }: { children: string }) => (
  <Text style={{ backgroundColor: blue, color: "white", padding: 4, marginTop: 14, fontFamily: "Helvetica-Bold", fontSize: 9 }}>
    {children}
  </Text>
);

export type HaldenForm = {
  insured: string;
  mailing: string;
  contact: string;
  business: string;
  yearsInBusiness: string;
  employees: string;
  start: string;
  end: string;
  value: string;
  locations: string;
  building?: [label: string, value: string][];
  losses: string[][];
  lossNote: string;
  remarks: string;
  signed: string;
};

export function HaldenApplication(form: HaldenForm) {
  return (
    <Pdf title={`Application - ${form.insured}`} author="Halden Brokerage">
      <Sheet style={page}>
        <Header part="Part 1: Applicant and coverage" />
        <Title>APPLICANT</Title>
        <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
          <Box label="Named insured" value={form.insured} width={60} />
          <Box label="Contact" value={form.contact} width={40} />
          <Box label="Mailing address" value={form.mailing} width={100} />
          <Box label="Nature of business" value={form.business} width={60} />
          <Box label="Years in business" value={form.yearsInBusiness} width={20} />
          <Box label="Employees" value={form.employees} width={20} />
        </View>
        <Title>COVERAGE REQUESTED</Title>
        <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
          <Box label="Proposed start date" value={form.start} width={25} />
          <Box label="Proposed end date" value={form.end} width={25} />
          <Box label="Total insured value" value={form.value} width={50} />
          <Box label="Number of locations" value={form.locations} width={100} />
        </View>
        {form.building && (
          <>
            <Title>BUILDING DETAILS</Title>
            <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
              {form.building.map(([label, value]) => (
                <Box key={label} label={label} value={value} width={50} />
              ))}
            </View>
          </>
        )}
      </Sheet>
      <Sheet style={page}>
        <Header part="Part 2: Loss history and signature" />
        <Title>LOSS HISTORY, LAST 5 YEARS</Title>
        {form.losses.length > 0 && (
          <Table
            widths={[16, 20, 34, 16, 14]}
            head={["Date of loss", "Type", "Description", "Paid", "Status"]}
            rows={form.losses}
            look={{
              head: { fontFamily: "Helvetica-Bold", fontSize: 8, padding: 5, backgroundColor: "#e6ecf3" },
              cell: { padding: 5, borderBottom: "0.5 solid #9fb0c3" },
            }}
          />
        )}
        <Text style={{ marginTop: 8 }}>{form.lossNote}</Text>
        <Title>REMARKS</Title>
        <Text style={{ marginTop: 8, fontSize: 9.5, lineHeight: 1.4 }}>{form.remarks}</Text>
        <Text style={{ marginTop: 40, lineHeight: 1.4, fontSize: 8.5 }}>
          The applicant states that the information in this application is true to the best of their knowledge.
        </Text>
        <View style={{ ...sheetStyles.between, marginTop: 26 }}>
          <Text style={{ borderTop: "0.75 solid black", paddingTop: 4, width: "55%" }}>
            Signed for the applicant: {form.signed}
          </Text>
          <Text style={{ borderTop: "0.75 solid black", paddingTop: 4, width: "35%" }}>December 2026</Text>
        </View>
      </Sheet>
    </Pdf>
  );
}
