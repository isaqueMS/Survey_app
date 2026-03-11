const CCTVTemplate = (data) => {
    const { 
        unidade, dataRelatorio, tecnicos, objetivo, atividades, 
        observacoes, fotos, redeNVR, redeCam, adminUser, 
        signature, sgtoLogo, brasaoLogo 
    } = data;

    return `
        <html>
        <head>
            <style>
                @page { margin: 20px; }
                body { font-family: 'Helvetica', 'Arial', sans-serif; color: #000; margin: 0; padding: 10px; }
                .container { border: 2px solid #003366; padding: 15px; min-height: 95vh; position: relative; }
                
                /* Header */
                .header-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; border-bottom: 2px solid #003366; }
                .header-table td { padding: 10px; vertical-align: middle; text-align: center; }
                .header-logo-left { width: 80px; }
                .header-logo-right { width: 100px; }
                .header-text { flex: 1; }
                .main-title { font-size: 14px; font-weight: bold; margin: 0; text-transform: uppercase; }
                .sub-title { font-size: 11px; font-weight: bold; margin: 2px 0; }
                
                /* Blue Banner */
                .blue-banner { 
                    background-color: #4A90E2; 
                    color: white; 
                    padding: 8px; 
                    font-weight: bold; 
                    text-align: center; 
                    margin: 15px 0; 
                    text-transform: uppercase;
                    font-size: 14px;
                    border: 1px solid #003366;
                }
                
                /* Info Table */
                .info-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
                .info-table td { border: 1.5px solid #000; padding: 10px; font-size: 13px; vertical-align: top; }
                .info-label { font-weight: bold; width: 150px; text-transform: uppercase; background-color: #fff; }
                .info-value { background-color: #fff; }
                
                /* Sections */
                .section-title { font-size: 14px; font-weight: bold; margin-top: 20px; margin-bottom: 10px; }
                .section-content { font-size: 13px; line-height: 1.4; margin-left: 20px; text-align: justify; }
                
                /* Photos */
                .photo-container { margin-top: 20px; text-align: center; }
                .main-photo { width: 90%; border: 1px solid #ccc; margin-bottom: 15px; }
                
                .photo-grid { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; margin-top: 15px; }
                .photo-item { width: 45%; border: 1px solid #ccc; padding: 5px; background: #fff; }
                .photo-img { width: 100%; height: 250px; object-fit: cover; }
                .photo-meta { font-size: 10px; color: #333; margin-top: 5px; font-weight: bold; }

                /* Footer Signature */
                .footer-signatures { margin-top: 50px; display: flex; flex-direction: column; align-items: center; gap: 20px; }
                .signature-item { text-align: center; width: 250px; }
                .sig-img { height: 60px; object-fit: contain; }
                .sig-line { border-top: 1px solid #000; margin: 5px 0; }
                .sig-name { font-size: 12px; font-weight: bold; }
                .sig-title { font-size: 11px; }
                .location-date { margin-top: 30px; font-size: 12px; }

                /* Page Break */
                .page-break { page-break-before: always; }
            </style>
        </head>
        <body>
            <div class="container">
                <table class="header-table">
                    <tr>
                        <td style="width: 20%;"><img src="${brasaoLogo}" class="header-logo-left" /></td>
                        <td class="header-text">
                            <p class="main-title">GOVERNO DO ESTADO DA BAHIA</p>
                            <p class="sub-title">SSP – SECRETARIA DE SEGURANÇA PÚBLICA</p>
                            <p class="sub-title">SGTO – SUPERINTENDÊNCIA DE GESTÃO TECNOLÓGICA E ORGANIZACIONAL</p>
                            <p class="sub-title">DIRETORIA DE VIDEOMONITORAMENTO</p>
                            <p class="sub-title">COORDENAÇÃO DE VIDEOMONITORAMENTO</p>
                        </td>
                        <td style="width: 20%;"><img src="${sgtoLogo}" class="header-logo-right" /></td>
                    </tr>
                </table>

                <div class="blue-banner">RELATORIO DE SERVIÇO TÉCNICA</div>

                <table class="info-table">
                    <tr>
                        <td class="info-label">UNIDADE:</td>
                        <td class="info-value">${unidade}</td>
                    </tr>
                    <tr>
                        <td class="info-label">DATA:</td>
                        <td class="info-value">${dataRelatorio}</td>
                    </tr>
                    <tr>
                        <td class="info-label">TÉCNICOS SGTO:</td>
                        <td class="info-value">${tecnicos}</td>
                    </tr>
                </table>

                <div class="section-title">1. OBJETIVO</div>
                <div class="section-content">
                    <p>1.1 ${objetivo}</p>
                </div>

                <div class="section-title">2. ATIVIDADES DESENVOLVIDAS</div>
                <div class="section-content">
                    <p>${atividades.split('\n').map((line, idx) => `2.${idx + 1}. ${line}`).join('<br/>') || 'Instalação e configuração de sistema de CFTV concluída.'}</p>
                </div>

                <div class="section-title">3. OBSERVAÇÃO</div>
                <div class="section-content">
                    <p>${observacoes || 'Sem observações adicionais.'}</p>
                </div>

                <div class="section-title">4. RELATÓRIO FOTOGRÁTICO</div>
                <div class="photo-grid">
                    ${fotos.slice(0, 2).map(f => `
                        <div class="photo-item">
                            <img src="${f.uri}" class="photo-img" />
                            <div class="photo-meta">${f.descricao || ''}</div>
                            <div class="photo-meta">${f.location} | ${f.timestamp}</div>
                        </div>
                    `).join('')}
                </div>
            </div>

            <!-- Page 2 -->
            <div class="container page-break">
                <div class="photo-grid">
                    ${fotos.slice(2).map(f => `
                        <div class="photo-item">
                            <img src="${f.uri}" class="photo-img" />
                            <div class="photo-meta">${f.descricao || ''}</div>
                            <div class="photo-meta">${f.location} | ${f.timestamp}</div>
                        </div>
                    `).join('')}
                </div>

                <div class="section-title">1. CONFIGURAÇÃO DA REDE DO NVR HIKVISION</div>
                <div class="section-content">
                    IP do: ${redeNVR.ip}<br/>
                    Máscara: ${redeNVR.mask || '255.255.255.0'}<br/>
                    Gateway: ${redeNVR.gateway}
                </div>

                <div class="section-title">CONFIGURAÇÃO DA REDE DAS CÂMERAS</div>
                <div class="section-content">
                    Ranger de IP: ${redeCam.range}<br/>
                    Máscara: ${redeCam.mask || '255.255.255.0'}<br/>
                    Gateway Câmeras: ${redeCam.gateway}
                </div>

                <div class="section-title">USUÁRIOS / ADMINISTRADOR</div>
                <div class="section-content">
                    Usuário: ${adminUser.user}<br/>
                    Senha: ${adminUser.pass}
                </div>

                <div class="footer-signatures">
                    <div class="signature-item">
                        <img src="${signature}" class="sig-img" />
                        <div class="sig-line"></div>
                        <div class="sig-name">${tecnicos}</div>
                        <div class="sig-title">Técnico DVM</div>
                    </div>
                    <div class="location-date">
                        Salvador, ${dataRelatorio}
                    </div>
                </div>
            </div>
        </body>
        </html>
    `;
};

export default CCTVTemplate;
