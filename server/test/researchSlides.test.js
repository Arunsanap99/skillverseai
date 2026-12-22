import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { buildResearchPptxBuffer } from '../src/services/deepResearchMultimodal.service.js';

test('deck separates presenter notes, keeps links and skips dividers', async () => {
  const file = await buildResearchPptxBuffer({
    title: 'Search', report: '## Find the midpoint\n- [Read the guide](https://example.org)\n- Compare values\nNotes: Demonstrate with seven items.\n---\n## Wrap up\n- Repeat until found',
  });
  const deck = await JSZip.loadAsync(file);
  const slide = await deck.file('ppt/slides/slide2.xml').async('string');
  assert.match(slide, /Read the guide/);
  assert.doesNotMatch(slide, /Demonstrate|---|https:/);
  assert.match(await deck.file('ppt/notesSlides/notesSlide2.xml').async('string'), /Demonstrate/);
  assert.match(await deck.file('ppt/slides/_rels/slide2.xml.rels').async('string'), /example.org/);
});
