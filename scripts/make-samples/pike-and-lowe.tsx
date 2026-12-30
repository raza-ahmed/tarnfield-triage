import { Text, View } from "@react-pdf/renderer";
import { Pdf, Sheet, Table } from "./pdf";

// Pike and Lowe sends a short typed summary.

const page = { fontFamily: "Courier", fontSize: 10, padding: 54 };

export function PikeSummary({
  reference,
  insured,
  lines,
  notes,
  statement,
}: {
  reference: string;
  insured: string;
  lines: [label: string, value: string][];
  notes: string;
  statement?: { widths: number[]; head: string[]; rows: string[][] };
}) {
  return (
    <Pdf title={`Risk summary - ${insured}`} author="Pike and Lowe">
      <Sheet style={page}>
        <Text style={{ fontFamily: "Courier-Bold", fontSize: 14 }}>PIKE AND LOWE</Text>
        <Text style={{ marginTop: 4 }}>Risk summary   Ref {reference}</Text>
        <View style={{ borderBottom: "1 dashed black", marginVertical: 14 }} />
        {lines.map(([label, value]) => (
          <View key={label} style={{ flexDirection: "row", marginBottom: 9 }}>
            <Text style={{ width: 150 }}>{label}</Text>
            <Text style={{ flex: 1 }}>{value}</Text>
          </View>
        ))}
        <View style={{ borderBottom: "1 dashed black", marginVertical: 14 }} />
        <Text style={{ fontFamily: "Courier-Bold", marginBottom: 6 }}>NOTES</Text>
        <Text style={{ fontSize: 10, lineHeight: 1.5 }}>{notes}</Text>
        <Text style={{ marginTop: 30 }}>Gareth Pike / 517-555-0187</Text>
      </Sheet>
      {statement && (
        <Sheet style={page}>
          <Text style={{ fontFamily: "Courier-Bold", fontSize: 12, marginBottom: 14 }}>STATEMENT OF VALUES</Text>
          <Table
            widths={statement.widths}
            head={statement.head}
            rows={statement.rows}
            look={{
              head: { fontFamily: "Courier-Bold", fontSize: 7.5, padding: 4, border: "0.5 solid black" },
              cell: { fontSize: 7.5, padding: 4, border: "0.5 solid black" },
            }}
          />
        </Sheet>
      )}
    </Pdf>
  );
}
