import * as pdfParse from 'pdf-parse';

interface PDFData {
  title: string;
  content: string;
  metadata: Record<string, any>;
}

export async function parsePDF(buffer: Buffer): Promise<PDFData> {
  try {
    const data = await pdfParse(buffer);
    
    return {
      title: data.info?.Title || 'Untitled PDF',
      content: data.text,
      metadata: {
        pages: data.numpages,
        info: data.info,
        author: data.info?.Author,
        creator: data.info?.Creator,
        producer: data.info?.Producer,
        creationDate: data.info?.CreationDate,
        modificationDate: data.info?.ModDate,
      },
    };
  } catch (error) {
    throw new Error(`Failed to parse PDF: ${error.message}`);
  }
}