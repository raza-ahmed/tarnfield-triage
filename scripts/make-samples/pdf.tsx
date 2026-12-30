import { Document, Font, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { ReactNode } from "react";

// Never split a word over two lines: a source snippet must appear as written.
Font.registerHyphenationCallback((word) => [word]);

type Style = Record<string, string | number>;

export function Pdf({ title, author, children }: { title: string; author: string; children: ReactNode }) {
  return (
    <Document title={title} author={author} creationDate={new Date("2026-12-28T10:00:00Z")}>
      {children}
    </Document>
  );
}

export function Sheet({ style, children }: { style: Style; children: ReactNode }) {
  return (
    <Page size="LETTER" style={{ padding: 48, fontSize: 10, ...style }}>
      {children}
    </Page>
  );
}

export function Table({
  widths,
  head,
  rows,
  look,
}: {
  widths: number[];
  head: string[];
  rows: string[][];
  look: { head: Style; cell: Style; row?: Style };
}) {
  const line = (cells: string[], style: Style, key: string | number, rowStyle: Style = {}) => (
    <View key={key} style={{ flexDirection: "row", ...rowStyle }} wrap={false}>
      {cells.map((cell, i) => (
        <Text key={i} style={{ width: `${widths[i]}%`, ...style }}>
          {cell}
        </Text>
      ))}
    </View>
  );
  return (
    <View>
      {line(head, look.head, "head")}
      {rows.map((row, i) => line(row, look.cell, i, look.row))}
    </View>
  );
}

export const sheetStyles = StyleSheet.create({
  row: { flexDirection: "row" },
  between: { flexDirection: "row", justifyContent: "space-between" },
});
