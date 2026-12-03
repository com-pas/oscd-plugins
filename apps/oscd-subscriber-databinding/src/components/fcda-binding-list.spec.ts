import { describe, expect, it } from 'vitest';

import { isFcdaRowSelected } from './fcda-binding-list';

const sharedDataSet = `<?xml version="1.0" encoding="UTF-8"?>
<SCL version="2007" revision="B" xmlns="http://www.iec.ch/61850/2003/SCL">
  <IED name="IED2">
    <AccessPoint name="AP1">
      <Server>
        <LDevice inst="ldInst1">
          <LN0 lnClass="LLN0" inst="" lnType="LLN0">
            <DataSet name="datSet">
              <FCDA ldInst="ldInst" prefix="prefix" lnClass="LLN0" doName="Beh" daName="q" fc="ST" />
            </DataSet>
            <GSEControl name="pr1" datSet="datSet" />
            <GSEControl name="pr2" datSet="datSet" />
          </LN0>
        </LDevice>
      </Server>
    </AccessPoint>
  </IED>
</SCL>`;

describe('isFcdaRowSelected', () => {
  it('selects only the clicked GOOSE when two controls share one FCDA node', () => {
    const doc = new DOMParser().parseFromString(sharedDataSet, 'application/xml');
    const pr1 = doc.querySelector('GSEControl[name="pr1"]');
    const pr2 = doc.querySelector('GSEControl[name="pr2"]');
    const behQ = doc.querySelector('FCDA[doName="Beh"][daName="q"]');

    if (!pr1 || !pr2 || !behQ) {
      throw new Error('Shared DataSet fixture is incomplete');
    }

    const pr1Fcda = pr1.parentElement?.querySelector(
      ':scope > DataSet[name="datSet"] > FCDA',
    );
    const pr2Fcda = pr2.parentElement?.querySelector(
      ':scope > DataSet[name="datSet"] > FCDA',
    );
    expect(pr1Fcda).toBe(pr2Fcda);
    expect(pr1Fcda).toBe(behQ);

    expect(isFcdaRowSelected(pr1, behQ, pr1, behQ)).toBe(true);
    expect(isFcdaRowSelected(pr1, behQ, pr2, behQ)).toBe(false);
  });
});
