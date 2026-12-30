import { Text, View } from "@react-pdf/renderer";
import { Pdf, Sheet, sheetStyles, Table } from "./pdf";

// Loss reports come from the insured's current insurer, not the broker.

export function NorthmoorLossRun(run: {
  insured: string;
  policy: string;
  period: string;
  rows: string[][];
  summary: string;
}) {
  const green = "#2f5d50";
  return (
    <Pdf title={`Loss run - ${run.insured}`} author="Northmoor Mutual">
      <Sheet style={{ fontFamily: "Helvetica", fontSize: 9, padding: 42 }}>
        <View style={{ ...sheetStyles.between, backgroundColor: green, color: "white", padding: 10 }}>
          <Text style={{ fontFamily: "Helvetica-Bold", fontSize: 13 }}>Northmoor Mutual</Text>
          <Text style={{ fontSize: 11 }}>LOSS RUN</Text>
        </View>
        <View style={{ marginVertical: 16, fontSize: 9, lineHeight: 1.6 }}>
          <Text>Policyholder: {run.insured}</Text>
          <Text>Policy number: {run.policy}</Text>
          <Text>Period covered: {run.period}</Text>
          <Text>Valued as of: December 15, 2026</Text>
        </View>
        {run.rows.length > 0 && (
          <Table
            widths={[18, 16, 34, 16, 16]}
            head={["Claim number", "Loss date", "Cause", "Total paid", "Status"]}
            rows={run.rows}
            look={{
              head: { fontFamily: "Helvetica-Bold", padding: 5, borderBottom: `1.5 solid ${green}` },
              cell: { padding: 5, borderBottom: "0.5 solid #cccccc" },
            }}
          />
        )}
        <Text style={{ marginTop: 14, fontFamily: "Helvetica-Bold" }}>{run.summary}</Text>
      </Sheet>
    </Pdf>
  );
}

export function FennimoreLossLetter(letter: { insured: string; policy: string; body: string }) {
  return (
    <Pdf title={`Claims letter - ${letter.insured}`} author="Fennimore Casualty">
      <Sheet style={{ fontFamily: "Times-Roman", fontSize: 11, padding: 72, lineHeight: 1.5 }}>
        <Text style={{ fontFamily: "Times-Bold", fontSize: 14 }}>Fennimore Casualty Company</Text>
        <Text style={{ fontSize: 9.5, marginBottom: 30 }}>Claims Records Department</Text>
        <Text>December 14, 2026</Text>
        <Text style={{ marginTop: 18 }}>Re: {letter.insured}</Text>
        <Text>Policy {letter.policy}</Text>
        <Text style={{ marginTop: 18 }}>To whom it may concern,</Text>
        <Text style={{ marginTop: 10 }}>{letter.body}</Text>
        <Text style={{ marginTop: 26 }}>L. Marchetti</Text>
        <Text>Claims Records</Text>
      </Sheet>
    </Pdf>
  );
}
