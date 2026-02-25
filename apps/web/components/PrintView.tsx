import React from 'react';
import { useTranslation } from '../hooks/useTranslation';

interface PrintViewProps {
  leagueName: string;
  title: string;
  leagueLogoUrl: string | null;
  federationLogoUrl: string | null;
  programmingCommitteeStampUrl: string | null;
  refereesCommitteeStampUrl: string | null;
  children: React.ReactNode;
}

const PrintView: React.FC<PrintViewProps> = ({ leagueName, title, leagueLogoUrl, federationLogoUrl, children, programmingCommitteeStampUrl, refereesCommitteeStampUrl }) => {
  const { t } = useTranslation();

  return (
    <div className="p-8 font-sans text-black bg-white min-h-screen">
      <table className="w-full border-collapse">
        <thead className="table-header-group">
          <tr>
            <td>
              <header className="pb-4 mb-6 border-b-4 border-theme">
                <div className="flex justify-between items-center print-header-container">
                  <div className="w-1/4 flex justify-start">
                    {leagueLogoUrl && <img src={leagueLogoUrl} alt="League Logo" className="h-20 w-auto object-contain max-w-full" />}
                  </div>
                  <div className="w-1/2 text-center">
                    <h1 className="text-3xl font-bold text-theme">{leagueName}</h1>
                    <h2 className="text-2xl text-gray-700">{title}</h2>
                  </div>
                  <div className="w-1/4 flex justify-end">
                    {federationLogoUrl && <img src={federationLogoUrl} alt="Federation Logo" className="h-20 w-auto object-contain max-w-full" />}
                  </div>
                </div>
              </header>
            </td>
          </tr>
        </thead>

        <tbody className="table-row-group">
          <tr>
            <td>
              <main className="py-2">
                {children}
              </main>
            </td>
          </tr>
        </tbody>

        <tfoot className="table-footer-group">
          <tr>
            <td>
              <footer className="mt-8 pt-6 border-t-2 border-gray-300 printable-footer">
                <div className="flex justify-around items-start text-center rtl-flex-flip">
                  <div className="w-1/2 px-4">
                    <h4 className="font-bold text-lg text-theme">{t('headOfProgrammingCommittee')}</h4>
                    <div className="mt-12 mb-2 border-b border-gray-400 w-3/4 mx-auto"></div>
                    <div className="mt-4 h-24 w-48 mx-auto flex items-center justify-center">
                      {programmingCommitteeStampUrl ? (
                        <img src={programmingCommitteeStampUrl} alt="Programming Committee Stamp" className="max-h-full max-w-full object-contain" />
                      ) : (
                        <div className="border-2 border-dashed border-gray-400 h-full w-full flex items-center justify-center">
                          <span className="text-gray-500 text-sm">{t('signatureAndStamp')}</span>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="w-1/2 px-4">
                    <h4 className="font-bold text-lg text-theme">{t('headOfRefereesCommittee')}</h4>
                    <div className="mt-12 mb-2 border-b border-gray-400 w-3/4 mx-auto"></div>
                    <div className="mt-4 h-24 w-48 mx-auto flex items-center justify-center">
                      {refereesCommitteeStampUrl ? (
                        <img src={refereesCommitteeStampUrl} alt="Referees Committee Stamp" className="max-h-full max-w-full object-contain" />
                      ) : (
                        <div className="border-2 border-dashed border-gray-400 h-full w-full flex items-center justify-center">
                          <span className="text-gray-500 text-sm">{t('signatureAndStamp')}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </footer>
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
};

export default PrintView;