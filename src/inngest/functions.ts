import { inngest } from './client'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SECRET_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const supabase = createClient(supabaseUrl, supabaseServiceKey)

export const processWebhookEvent = inngest.createFunction(
  { id: 'process-instagram-webhook', triggers: [{ event: 'instagram/webhook.received' }] },
  async ({ event, step }) => {
    const body = event.data

    await step.run('process-messages', async () => {
      console.log('Inngest: Processando evento Webhook')
      if (!body?.entry) return

      for (const entry of body.entry) {
        if (!entry.messaging) continue;
        
        for (const webhookEvent of entry.messaging) {
          if (!webhookEvent.message) continue;

          const senderId = webhookEvent.sender.id;
          const recipientId = webhookEvent.recipient.id; // Nosso ig_user_id oficial
          const messageText = webhookEvent.message.text;
          
          console.log(`Nova mensagem Inngest de ${senderId} para ${recipientId}: ${messageText}`)

          // 1. Identificar a qual Workspace essa mensagem pertence
          const { data: account } = await supabase
            .from('instagram_accounts')
            .select('workspace_id, access_token')
            .eq('ig_user_id', recipientId)
            .single()

          if (!account) {
            console.log(`Conta IG ${recipientId} não encontrada no banco.`);
            continue;
          }

          const workspaceId = account.workspace_id;
          const pageAccessToken = account.access_token;

          // 2. Localizar ou Criar Contato
          let { data: contact } = await supabase
            .from('contacts')
            .select('id')
            .eq('workspace_id', workspaceId)
            .eq('ig_scoped_id', senderId)
            .single()

          if (!contact) {
            const { data: newContact, error } = await supabase
              .from('contacts')
              .insert({
                workspace_id: workspaceId,
                ig_scoped_id: senderId,
                name: 'Lead do Instagram' // Aqui poderíamos bater na Graph API pra pegar o perfil
              })
              .select('id')
              .single()
            if (!error && newContact) contact = newContact;
          }

          if (!contact) continue;

          // 3. Localizar ou Criar Conversação
          let { data: conversation } = await supabase
            .from('conversations')
            .select('id, status')
            .eq('workspace_id', workspaceId)
            .eq('contact_id', contact.id)
            .single()

          if (!conversation) {
            const { data: newConv, error } = await supabase
              .from('conversations')
              .insert({
                workspace_id: workspaceId,
                contact_id: contact.id,
                instagram_account_id: recipientId,
                status: 'bot_active'
              })
              .select('id, status')
              .single()
            if (!error && newConv) conversation = newConv;
          }

          if (!conversation) continue;

          // 4. Inserir a mensagem recebida no banco (Realtime vai disparar na UI do usuário)
          await supabase.from('messages').insert({
            conversation_id: conversation.id,
            sender_type: 'user',
            message_type: 'text',
            content: messageText
          });

          // Atualiza last_interaction
          await supabase.from('conversations').update({ last_interaction_at: new Date().toISOString() }).eq('id', conversation.id);

          // 5. Motor do Fluxo (Se o bot estiver ativo)
          if (conversation.status === 'bot_active') {
            // Pega os fluxos ativos desse workspace
            const { data: flows } = await supabase
              .from('flows')
              .select('flow_data, triggers')
              .eq('workspace_id', workspaceId)
              .eq('status', 'active')
            
            if (flows && flows.length > 0) {
              // Simples motor: Pega o primeiro fluxo ativo (MVP)
              const flow = flows[0];
              const nodes = flow.flow_data?.nodes || [];
              const edges = flow.flow_data?.edges || [];

              // Encontra o nó gatilho
              const triggerNode = nodes.find((n: any) => n.type === 'triggerNode');
              if (triggerNode) {
                // Encontra a aresta que sai do gatilho
                const outgoingEdge = edges.find((e: any) => e.source === triggerNode.id);
                if (outgoingEdge) {
                  // Encontra o nó destino (Mensagem)
                  const messageNode = nodes.find((n: any) => n.id === outgoingEdge.target);
                  
                  if (messageNode && messageNode.type === 'messageNode') {
                    // Texto padrão se não tiver sido editado
                    const responseText = messageNode.data?.text || 'Mensagem do Fluxo (Edite no painel)';
                    
                    // Dispara a Send API
                    const metaUrl = `https://graph.facebook.com/v19.0/${recipientId}/messages`;
                    const metaBody = {
                      recipient: { id: senderId },
                      message: { text: responseText }
                    };

                    const metaRes = await fetch(metaUrl, {
                      method: 'POST',
                      headers: {
                        'Authorization': `Bearer ${pageAccessToken}`,
                        'Content-Type': 'application/json'
                      },
                      body: JSON.stringify(metaBody)
                    });

                    if (metaRes.ok) {
                      // Salva a resposta do bot no banco
                      await supabase.from('messages').insert({
                        conversation_id: conversation.id,
                        sender_type: 'bot',
                        message_type: 'text',
                        content: responseText
                      });
                    } else {
                      const errorData = await metaRes.json();
                      console.error("Erro Send API:", errorData);
                    }
                  }
                }
              }
            }
          }

        }
      }
    })

    return { message: 'Evento processado com sucesso' }
  }
)
