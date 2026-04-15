package com.interviewprep.document.service;

import com.interviewprep.common.exception.BadRequestException;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.apache.poi.xwpf.usermodel.XWPFParagraph;
import org.apache.poi.xwpf.usermodel.XWPFTable;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;

@Service
public class FileParserService {

    public String parsePdf(InputStream is) throws IOException {
        try (PDDocument doc = Loader.loadPDF(is.readAllBytes())) {
            PDFTextStripper stripper = new PDFTextStripper();
            stripper.setSortByPosition(true);
            return normalizeWhitespace(stripper.getText(doc));
        }
    }

    public String parseDocx(InputStream is) throws IOException {
        try (XWPFDocument doc = new XWPFDocument(is)) {
            StringBuilder sb = new StringBuilder();
            doc.getBodyElements().forEach(el -> {
                if (el instanceof XWPFParagraph p) {
                    sb.append(p.getText()).append("\n");
                } else if (el instanceof XWPFTable t) {
                    t.getRows().forEach(row ->
                        row.getTableCells().forEach(cell ->
                            sb.append(cell.getText()).append(" ")));
                    sb.append("\n");
                }
            });
            return normalizeWhitespace(sb.toString());
        }
    }

    public String parseResume(MultipartFile file) throws IOException {
        String filename = file.getOriginalFilename() != null
            ? file.getOriginalFilename().toLowerCase() : "";
        if (filename.endsWith(".pdf")) {
            return parsePdf(file.getInputStream());
        } else if (filename.endsWith(".docx")) {
            return parseDocx(file.getInputStream());
        }
        throw new BadRequestException(
            "Unsupported file type. Please upload a PDF or DOCX file.");
    }

    private String normalizeWhitespace(String text) {
        if (text == null) return "";
        return text.replaceAll("\\r\\n|\\r", "\n")
                   .replaceAll("[ \\t]+", " ")
                   .replaceAll("\\n{3,}", "\n\n")
                   .trim();
    }
}
