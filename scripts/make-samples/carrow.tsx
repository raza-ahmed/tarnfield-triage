import { Text, View } from "@react-pdf/renderer";
import { Pdf, Sheet, Table } from "./pdf";

// Carrow Partners writes letters, with any table at the back.

const page = { fontFamily: "Times-Roman", fontSize: 11.5, padding: 64, lineHeight: 1.45 };

function Letterhead() {
  return (
    <View style={{ alignItems: "center", marginBottom: 26 }}>
      <Text style={{ fontFamily: "Times-Bold", fontSize: 19, letterSpacing: 3 }}>CARROW PARTNERS</Text>
      <Text style={{ fontFamily: "Times-Italic", fontSize: 10, marginTop: 8 }}>
        Insurance brokers. 212 Bellwether Street, Indianapolis, Indiana
      </Text>
    </View>
  );
}

export function CarrowLetter({
  subject,
  paragraphs,
  schedule,
}: {
  subject: string;
  paragraphs: string[];
  schedule?: { title: string; widths: number[]; head: string[]; rows: string[][]; note: string };
}) {
  return (
    <Pdf title={subject} author="Carrow Partners">
      <Sheet style={page}>
        <Letterhead />
        <Text style={{ marginBottom: 14 }}>To the underwriting team, Tarnfield Commercial Insurance</Text>
        <Text style={{ fontFamily: "Times-Bold", marginBottom: 12 }}>{subject}</Text>
        {paragraphs.map((text) => (
          <Text key={text} style={{ marginBottom: 11 }}>
            {text}
          </Text>
        ))}
        <Text style={{ marginTop: 10 }}>Yours sincerely,</Text>
        <Text style={{ fontFamily: "Times-Italic", fontSize: 15, marginTop: 14 }}>Simon Achterberg</Text>
        <Text>Simon Achterberg, Senior Broker</Text>
      </Sheet>
      {schedule && (
        <Sheet style={page}>
          <Text style={{ fontFamily: "Times-Bold", fontSize: 14, marginBottom: 14 }}>{schedule.title}</Text>
          <Table
            widths={schedule.widths}
            head={schedule.head}
            rows={schedule.rows}
            look={{
              head: { fontFamily: "Times-Italic", fontSize: 10, paddingVertical: 4, paddingRight: 8, borderBottom: "1 solid black" },
              cell: { fontSize: 10.5, paddingVertical: 5, paddingRight: 8 },
            }}
          />
          <Text style={{ marginTop: 16, fontSize: 10.5 }}>{schedule.note}</Text>
        </Sheet>
      )}
    </Pdf>
  );
}
