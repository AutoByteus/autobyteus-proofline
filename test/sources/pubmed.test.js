import test from 'node:test';
import assert from 'node:assert/strict';
import { parseArticles } from '../../src/backend/sources/pubmed.js';

const XML = `<PubmedArticleSet><PubmedArticle><MedlineCitation><PMID Version="1">123</PMID><Article><Journal><JournalIssue><PubDate><Year>2025</Year></PubDate></JournalIssue><Title>Cancer research</Title></Journal><ArticleTitle>KRAS &amp; NF-&#x3ba;B signalling</ArticleTitle><Abstract><AbstractText Label="BACKGROUND">Text with <i>markup</i> and &lt;5%.</AbstractText><AbstractText>Second part.</AbstractText></Abstract></Article></MedlineCitation></PubmedArticle><PubmedArticle><MedlineCitation><PMID>456</PMID><Article><ArticleTitle>No abstract here</ArticleTitle></Article></MedlineCitation></PubmedArticle></PubmedArticleSet>`;

test('parses id, title, year, journal and labelled abstract; decodes entities; skips articles without abstract', () => {
  const [a, ...rest] = parseArticles(XML);
  assert.equal(rest.length, 0);
  assert.equal(a.pmid, '123');
  assert.equal(a.title, 'KRAS & NF-κB signalling');
  assert.equal(a.year, '2025');
  assert.equal(a.journal, 'Cancer research');
  assert.equal(a.abstract, 'BACKGROUND: Text with markup and <5%. Second part.');
});
