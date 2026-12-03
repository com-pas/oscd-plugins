import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';
import { isInsert } from '@openscd/oscd-api/utils.js';
import type { EditV2 } from '@openscd/oscd-api';

import { getSubscribedExtRefElements } from '../foundation';
import { subscribeFcdaToLn } from './subscription';

const sclXml = `<?xml version="1.0" encoding="UTF-8"?>
<SCL version="2007" revision="B" xmlns="http://www.iec.ch/61850/2003/SCL">
  <IED name="Publisher">
    <AccessPoint name="AP">
      <Server>
        <LDevice inst="LD0">
          <LN0 lnClass="LLN0" inst="" lnType="LN0">
            <DataSet name="dataset">
              <FCDA ldInst="LD0" lnClass="MMXU" lnInst="1" doName="PhV" daName="phsA.cVal.mag.f" fc="MX" />
              <FCDA ldInst="LD0" lnClass="MMXU" lnInst="1" doName="A" daName="phsA.cVal.mag.f" fc="MX" />
            </DataSet>
            <GSEControl name="gcb" datSet="dataset" />
          </LN0>
        </LDevice>
      </Server>
    </AccessPoint>
  </IED>
  <IED name="Subscriber">
    <AccessPoint name="AP">
      <Server>
        <LDevice inst="LD0">
          <LN0 lnClass="LLN0" inst="" lnType="LN0">SUBSCRIBER_INPUTS_LN0</LN0>
          <LN prefix="" lnClass="MMXU" inst="1" lnType="MMXU">SUBSCRIBER_INPUTS_LN</LN>
        </LDevice>
      </Server>
    </AccessPoint>
  </IED>
</SCL>`;

function createDocument(
  inputs: string,
  inputParent: 'LN0' | 'LN' = 'LN0',
): XMLDocument {
  return new DOMParser().parseFromString(
    sclXml
      .replace('SUBSCRIBER_INPUTS_LN0', inputParent === 'LN0' ? inputs : '')
      .replace('SUBSCRIBER_INPUTS_LN', inputParent === 'LN' ? inputs : ''),
    'application/xml',
  );
}

function getElements(doc: XMLDocument): {
  controlBlock: Element;
  firstFcda: Element;
  secondFcda: Element;
  subscriberLn0: Element;
  subscriberLn: Element;
} {
  const controlBlock = doc.querySelector('GSEControl[name="gcb"]');
  const fcdas = doc.querySelectorAll('DataSet[name="dataset"] > FCDA');
  const subscriberLn0 = doc.querySelector(
    'IED[name="Subscriber"] > AccessPoint > Server > LDevice > LN0',
  );
  const subscriberLn = doc.querySelector(
    'IED[name="Subscriber"] > AccessPoint > Server > LDevice > LN',
  );

  if (!controlBlock || fcdas.length !== 2 || !subscriberLn0 || !subscriberLn) {
    throw new Error('Test SCL fixture is incomplete');
  }

  return {
    controlBlock,
    firstFcda: fcdas[0],
    secondFcda: fcdas[1],
    subscriberLn0,
    subscriberLn,
  };
}

describe('subscribeFcdaToLn', () => {
  it('creates Inputs and ExtRef together for a new binding', () => {
    const doc = createDocument('');
    const { controlBlock, firstFcda, subscriberLn0 } = getElements(doc);

    const inserts = subscribeFcdaToLn(
      subscriberLn0,
      firstFcda,
      controlBlock,
    ).filter(isInsert);
    const inputsInsert = inserts.find(edit => edit.node.nodeName === 'Inputs');
    const extRefInsert = inserts.find(edit => edit.node.nodeName === 'ExtRef');

    expect(inputsInsert).toBeDefined();
    expect(extRefInsert).toBeDefined();
    expect(extRefInsert?.parent).toBe(inputsInsert?.node);
  });

  it('adds a new ExtRef to existing Inputs without inserting another Inputs', () => {
    const existingExtRef = `<Inputs>
      <ExtRef iedName="Publisher" ldInst="LD0" lnClass="MMXU" lnInst="1" doName="PhV" daName="phsA.cVal.mag.f" serviceType="GOOSE" srcLDInst="LD0" srcLNClass="LLN0" srcCBName="gcb" />
    </Inputs>`;
    const doc = createDocument(existingExtRef, 'LN');
    const { controlBlock, secondFcda, subscriberLn } = getElements(doc);
    const inputs = subscriberLn.querySelector(':scope > Inputs');

    if (!inputs) {
      throw new Error('Existing Inputs element is missing');
    }

    const inserts = subscribeFcdaToLn(
      subscriberLn,
      secondFcda,
      controlBlock,
    ).filter(isInsert);

    expect(inserts).toHaveLength(1);
    expect(inserts[0].node.nodeName).toBe('ExtRef');
    expect(inserts[0].parent).toBe(inputs);
  });

  it('does not add a duplicate ExtRef for an existing binding', () => {
    const existingExtRef = `<Inputs>
      <ExtRef iedName="Publisher" ldInst="LD0" lnClass="MMXU" lnInst="1" doName="PhV" daName="phsA.cVal.mag.f" serviceType="GOOSE" srcLDInst="LD0" srcLNClass="LLN0" srcCBName="gcb" />
    </Inputs>`;
    const doc = createDocument(existingExtRef, 'LN');
    const { controlBlock, firstFcda, subscriberLn } = getElements(doc);

    expect(
      subscribeFcdaToLn(subscriberLn, firstFcda, controlBlock),
    ).toEqual([]);
  });
});

function applyInserts(edits: EditV2[]): void {
  for (const edit of edits) {
    if (isInsert(edit) && edit.parent instanceof Element) {
      edit.parent.insertBefore(edit.node, edit.reference);
    }
  }
}

describe('subscriber-data-binding-report-2_2.1.scd', () => {
  it('binds a logical node to the selected GOOSE when both controls share one FCDA', () => {
    const xml = readFileSync(
      resolve(
        dirname(fileURLToPath(import.meta.url)),
        '../../../../libs/global/dev/files/subscriber-data-binding-report-2_2.1.scd',
      ),
      'utf8',
    );
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    const pr1 = doc.querySelector('GSEControl[name="pr1"]');
    const pr2 = doc.querySelector('GSEControl[name="pr2"]');
    const behQ = doc.querySelector(
      'IED[name="IED2"] FCDA[doName="Beh"][daName="q"]',
    );
    const subscriberLn = doc.querySelector(
      'IED[name="IED"] LN[lnClass="MMXU"]',
    );

    if (!pr1 || !pr2 || !behQ || !subscriberLn) {
      throw new Error('report-2_2.1 fixture is incomplete');
    }

    expect(pr1.parentElement?.querySelector('DataSet > FCDA[daName="q"]')).toBe(
      behQ,
    );
    expect(pr2.parentElement?.querySelector('DataSet > FCDA[daName="q"]')).toBe(
      behQ,
    );

    applyInserts(subscribeFcdaToLn(subscriberLn, behQ, pr1));

    const extRef = subscriberLn.querySelector('ExtRef');
    expect(extRef?.getAttribute('srcCBName')).toBe('pr1');
    expect(extRef?.getAttribute('serviceType')).toBe('GOOSE');
    expect(
      getSubscribedExtRefElements(subscriberLn, 'GSEControl', behQ, pr1),
    ).toEqual([extRef]);
    expect(
      getSubscribedExtRefElements(subscriberLn, 'GSEControl', behQ, pr2),
    ).toEqual([]);
  });
});
