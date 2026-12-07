/**
 * Unit tests for the plugin's SCL foundation helpers.
 *
 * Note: The full plugin custom element uses @open-wc/scoped-elements plus
 * @webcomponents/scoped-custom-element-registry, both of which patch the
 * global CustomElementRegistry using primitives (Symbol-keyed reaction
 * stacks) that happy-dom 20 does not implement, so a true DOM-level smoke
 * test has to run in a real browser. This suite exercises the
 * framework-agnostic SCL parsing helpers the Lit components rely on.
 */
import { describe, it, expect } from 'vitest';

import {
  compareNames,
  getDescriptionAttribute,
  getNameAttribute,
  getSclSchemaVersion,
} from './foundation/scl';

const SAMPLE = `<?xml version="1.0" encoding="UTF-8"?>
<SCL xmlns="http://www.iec.ch/61850/2003/SCL" version="2007" revision="B" release="4">
  <IED name="IED_A" desc="alpha"/>
  <IED name="IED_B"/>
  <IED/>
</SCL>`;

const SCL_NS = 'http://www.iec.ch/61850/2003/SCL';

describe('foundation/scl', () => {
  const doc = new DOMParser().parseFromString(SAMPLE, 'application/xml');
  const [iedA, iedB, iedUnnamed] = Array.from(
    doc.getElementsByTagNameNS(SCL_NS, 'IED'),
  );

  describe('getSclSchemaVersion', () => {
    it('concatenates version, revision, and release from the SCL root', () => {
      expect(getSclSchemaVersion(doc)).toBe('2007B4');
    });
  });

  describe('getNameAttribute', () => {
    it('returns the name attribute when set', () => {
      expect(getNameAttribute(iedA)).toBe('IED_A');
    });

    it('returns undefined when the name attribute is missing', () => {
      expect(getNameAttribute(iedUnnamed)).toBeUndefined();
    });
  });

  describe('getDescriptionAttribute', () => {
    it('returns the desc attribute when set', () => {
      expect(getDescriptionAttribute(iedA)).toBe('alpha');
    });

    it('returns undefined when desc is missing', () => {
      expect(getDescriptionAttribute(iedB)).toBeUndefined();
    });
  });

  describe('compareNames', () => {
    it('compares two strings via localeCompare', () => {
      expect(compareNames('a', 'b')).toBeLessThan(0);
      expect(compareNames('b', 'a')).toBeGreaterThan(0);
      expect(compareNames('a', 'a')).toBe(0);
    });

    it('compares element name against a string', () => {
      expect(compareNames(iedA, 'IED_A')).toBe(0);
      expect(compareNames('IED_A', iedB)).toBeLessThan(0);
    });

    it('compares two elements by name attribute', () => {
      expect(compareNames(iedA, iedB)).toBeLessThan(0);
      expect(compareNames(iedB, iedA)).toBeGreaterThan(0);
    });
  });
});
