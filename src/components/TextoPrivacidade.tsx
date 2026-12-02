import React from 'react';

/** Resumo da política de privacidade mostrado dentro do app. */
const TextoPrivacidade: React.FC = () => (
  <div style={{ lineHeight: 1.5 }}>
    <h2>Seus dados ficam só com você</h2>
    <p>
      Este app guarda a agenda, a equipe, os serviços e os dados das suas clientes <b>somente neste
      celular</b>. Nada é enviado para servidores, nem para nós, desenvolvedores do app.
    </p>
    <ul>
      <li>
        <b>Quem decide sobre os dados é você</b> (o salão). Você é a responsável por usar os dados das
        suas clientes só para marcar e organizar os atendimentos.
      </li>
      <li>
        <b>Guarde só o necessário:</b> nome, telefone e observações do atendimento. Evite anotar dados
        sensíveis (como saúde) sem necessidade.
      </li>
      <li>
        <b>Exportar:</b> em Ajustes, você pode gerar um arquivo com todos os dados (backup ou para
        atender uma cliente que peça os dados dela).
      </li>
      <li>
        <b>Apagar:</b> você pode excluir uma cliente a qualquer momento, ou apagar todos os dados do
        app em Ajustes.
      </li>
      <li>
        Se você desinstalar o app ou perder o celular sem backup, os dados se perdem. Faça backups.
      </li>
    </ul>
  </div>
);

export default TextoPrivacidade;
