package com.interviewprep.document.service;

import com.interviewprep.common.exception.BadRequestException;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.apache.poi.xwpf.usermodel.XWPFParagraph;
import org.apache.poi.xwpf.usermodel.XWPFTable;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;

@Service
public class FileParserService {

    private static final Logger log = LoggerFactory.getLogger(FileParserService.class);

    public String parsePdf(InputStream is) throws IOException {
        if (is == null) {
            log.warn("parsePdf called with null InputStream, returning empty string");
            return "";
        }
        try (PDDocument doc = Loader.loadPDF(is.readAllBytes())) {
            PDFTextStripper stripper = new PDFTextStripper();
            stripper.setSortByPosition(true);
            String text = stripper.getText(doc);
            return normalizeWhitespace(text);
        } catch (Exception e) {
            log.warn("Failed to parse PDF content (possibly corrupted or empty file): {}", e.getMessage());
            return "";
        }
    }

    public String parseDocx(InputStream is) throws IOException {
        if (is == null) {
            log.warn("parseDocx called with null InputStream, returning empty string");
            return "";
        }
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
        } catch (Exception e) {
            log.warn("Failed to parse DOCX content (possibly corrupted or empty file): {}", e.getMessage());
            return "";
        }
    }

    public String parseResume(MultipartFile file) throws IOException {
        if (file == null) {
            log.warn("parseResume called with null file, returning empty string");
            return "";
        }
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
