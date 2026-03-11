const SurveyTemplate = (data) => {
    const { 
        nomeTecnico, numeroOrdem, unidade, observacoesPontos, 
        dataRelatorio, fotos, sgtoLogo, brasaoLogo 
    } = data;

    const photosHtml = (fotos || []).map((photo) => {
        const url = photo.url || photo.uri || '';
        const observacao = photo.observation || photo.descricao || 'Não disponível';
        const localizacao = photo.location || 'Não disponível';
        const latitude = photo.latitude || 'N/A';
        const longitude = photo.longitude || 'N/A';

        return `
            <div class="photo-item">
                <img src="${url}" class="photo-img" />
                <div class="photo-meta">${observacao}</div>
                <div class="photo-meta">${localizacao}</div>
                <div class="photo-meta">Lat: ${latitude} | Long: ${longitude}</div>
            </div>
        `;
    }).join('');

    return `
        <html>
        <head>
            <style>
                @page { size: A4; margin: 10mm; }
                body { font-family: 'Helvetica', 'Arial', sans-serif; color: #000; margin: 0; padding: 10px; }
                .container { border: 2px solid #003366; padding: 15px; min-height: 95vh; position: relative; }

                /* Header */
                .header-table { width: 100%; border-collapse: collapse; margin-bottom: 15px; border-bottom: 2px solid #003366; }
                .header-table td { padding: 8px; vertical-align: middle; text-align: center; }
                .header-logo { width: 90px; }
                .main-title { font-size: 14px; font-weight: bold; margin: 0; text-transform: uppercase; }
                .sub-title { font-size: 11px; font-weight: bold; margin: 2px 0; }

                /* Blue Banner */
                .blue-banner { 
                    background-color: #4A90E2; 
                    color: white; 
                    padding: 8px; 
                    font-weight: bold; 
                    text-align: center; 
                    margin: 10px 0; 
                    text-transform: uppercase;
                    font-size: 14px;
                    border: 1px solid #003366;
                }

                /* Info Table */
                .info-table { width: 100%; border-collapse: collapse; margin-bottom: 15px; }
                .info-table td { border: 1.5px solid #000; padding: 8px; font-size: 13px; }
                .info-label { font-weight: bold; width: 150px; text-transform: uppercase; }

                /* Section */
                .section-title { font-size: 14px; font-weight: bold; margin-top: 15px; margin-bottom: 8px; }
                .section-content { font-size: 13px; line-height: 1.6; margin-left: 15px; text-align: justify; }

                /* Photos */
                .photo-grid { display: flex; flex-wrap: wrap; gap: 10px; justify-content: space-between; margin-top: 10px; }
                .photo-item { width: 48%; border: 1px solid #ccc; padding: 5px; margin-bottom: 10px; background: #fff; }
                .photo-img { width: 100%; height: 220px; object-fit: cover; }
                .photo-meta { font-size: 10px; color: #333; margin-top: 3px; text-align: center; }

                /* Footer */
                .footer-signature { margin-top: 40px; text-align: center; }
                .sig-line { width: 200px; border-top: 1px solid #000; margin: 5px auto; }
                .sig-name { font-size: 12px; font-weight: bold; }
                .sig-title { font-size: 11px; }

                .page-break { page-break-before: always; }
            </style>
        </head>
        <body>
            <div class="container">
                <table class="header-table">
                    <tr>
                        <td style="width: 20%;"><img src="${brasaoLogo}" class="header-logo" /></td>
                        <td>
                            <p class="main-title">GOVERNO DO ESTADO DA BAHIA</p>
                            <p class="sub-title">SSP – SECRETARIA DE SEGURANÇA PÚBLICA</p>
                            <p class="sub-title">SGTO – SUPERINTENDÊNCIA DE GESTÃO TECNOLÓGICA E ORGANIZACIONAL</p>
                            <p class="sub-title">DIRETORIA DA TECNOLOGIA DA INFORMAÇÃO</p>
                            <p class="sub-title">COORDENAÇÃO DE VIDEOMONITORAMENTO</p>
                        </td>
                        <td style="width: 20%;"><img src="${sgtoLogo}" class="header-logo" /></td>
                    </tr>
                </table>

                <div class="blue-banner">RELATÓRIO DE SITE SURVEY</div>

                <table class="info-table">
                    <tr>
                        <td class="info-label">N° ORDEM:</td>
                        <td>${numeroOrdem}</td>
                    </tr>
                    <tr>
                        <td class="info-label">UNIDADE:</td>
                        <td>${unidade}</td>
                    </tr>
                    <tr>
                        <td class="info-label">DATA:</td>
                        <td>${dataRelatorio}</td>
                    </tr>
                    <tr>
                        <td class="info-label">TÉCNICOS:</td>
                        <td>${nomeTecnico}</td>
                    </tr>
                </table>

                <div class="section-title">1. OBJETIVO</div>
                <div class="section-content">
                    <p>Este relatório aborda o acompanhamento do Site Survey para a instalação de um sistema de câmeras. O Site Survey focou na análise crítica do ambiente, considerando fatores como visibilidade, iluminação e ângulos ideais.</p>
                    <p>Serão detalhadas as considerações do Site Survey, incluindo interferências potenciais e obstáculos, além dos requisitos elétricos e de rede para a operação contínua das câmeras.</p>
                    <p>A seleção estratégica do ponto de instalação é crucial para assegurar uma cobertura abrangente da área desejada. Este relatório visa fornecer a base para a implementação eficaz do sistema de monitoramento, otimizando a eficiência e precisão na captura de imagens no ambiente alvo.</p>
                </div>

                <div class="section-title">2. OBSERVAÇÕES</div>
                <div class="section-content">
                    <p>${observacoesPontos || 'Sem observações adicionais.'}</p>
                </div>

                <div class="section-title">3. RELATÓRIO FOTOGRÁFICO</div>
                <div class="photo-grid">
                    ${photosHtml}
                </div>
            </div>

            <!-- Page 2: Signature -->
            <div class="container page-break">
                <div class="footer-signature">
                    <div class="sig-line"></div>
                    <div class="sig-name">${nomeTecnico}</div>
                    <div class="sig-title">Técnico de Videomonitoramento</div>
                </div>
            </div>
        </body>
        </html>
    `;
};

export default SurveyTemplate;
