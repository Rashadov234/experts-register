import { formatDate } from '../utils/format.js';
import { Section } from './Shared.jsx';

export function MethodSection({ snapshotDate }) {
  return (
    <Section id="method" title="How this page was built">
      <div className="card method" style={{ marginTop: 18 }}>
        <div>
          <h3>Source</h3>
          <p>
            All data is from the Gherbal Initiative's dashboard{' '}
            <a href="https://elgherbal.org/en/dashboards/experts">
              "The register of court experts, bankruptcy trustees and settlement supervisors"
            </a>
            , which reads the Lebanese Official Gazette (Ministry of Justice, under decree-law 65 of 9 September 1983).
            It was taken from the dashboard's live database on{' '}
            <span>{snapshotDate ? formatDate(snapshotDate) : '15 December 2026'}</span>, with 910 of its Gazette page
            scans.
          </p>
        </div>
        <div>
          <h3>Counting names</h3>
          <p>
            A "name" is a distinct spelling once alef, hamza, taa marbuta and yaa variants are folded together. This is
            the method Gherbal's own search uses, and both give 15,740. That is 15,516 from the printed tables plus 224
            that appear only in amending decisions. The dashboard's headline tiles (15,850 names, 12,720 rows in Mount
            Lebanon, 5,962 in accounting) were computed from an earlier read and differ slightly. This page uses the
            live figures throughout.
          </p>
        </div>
        <div>
          <h3>Rows, people and places</h3>
          <p>
            The 26,542 rows are every printing of a name, so the same expert reprinted in 1998, 2010 and 2011 counts
            three times. The governorate and branch shown for a person are those of their latest printing, or of the
            change that names them if they were never on a table. Two people with identically spelled names would be
            merged, as on Gherbal.
          </p>
        </div>
        <div>
          <h3>Gaps</h3>
          <p>
            87 decisions, mostly from before 1990, have no scan here; their rows link to the issue on eljaride.org
            instead. One scan (decision 419 of 2007, page 2711) is missing from the source. Names keep the Gazette's
            spelling, typos included. Branch names in English are our translation of the Arabic headings, and less
            common branches stay in Arabic.
          </p>
        </div>
      </div>
    </Section>
  );
}

export function Footer() {
  return (
    <footer>
      <div className="wrap">
        Data: Gherbal Initiative, Open Data Platform, elgherbal.org · Lebanese Official Gazette. Retold as an
        interactive page. Names are public data, shown as printed.
      </div>
    </footer>
  );
}
