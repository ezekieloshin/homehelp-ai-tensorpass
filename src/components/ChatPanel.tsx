import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { ConnectionState } from '@tensorpass/aiconnect';
import { useAiChat } from '@tensorpass/aiconnect-react';
import { getSupportResponse, getSupportTopicLabel } from '../lib/support.ts';
import { homeHelpMcpTools, homeHelpSystemPrompt } from '../lib/tensorPass.ts';
import type { ChatMessage } from '../types/support.ts';
import { BookingLookup } from './BookingLookup.tsx';
import { BrandMark } from './BrandMark.tsx';
import { ConnectionStatus } from './ConnectionStatus.tsx';
import { SupportTicketForm } from './SupportTicketForm.tsx';

const initialMessages: ChatMessage[] = [
  {
    id: 'welcome',
    role: 'assistant',
    text: 'Hi! I’m HomeHelp AI’s local demo assistant. Ask about home services, appointments, pricing, coverage, cancellations, or rescheduling.',
  },
];

const suggestedQuestions = [
  'There’s a leak under my sink',
  'My heater isn’t turning on',
  'How do I look up DEMO-PLUMB-101?',
  'What are your service prices?',
];

export function ChatPanel({ state }: Readonly<{ state: ConnectionState }>) {
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState(initialMessages);
  const [isProcessing, setIsProcessing] = useState(false);
  const [ticketFormOpen, setTicketFormOpen] = useState(false);
  const messageSequence = useRef(0);
  const transcriptRef = useRef<HTMLDivElement>(null);
  const {
    turns,
    send,
    stop,
    busy: aiBusy,
    error: aiError,
    refusal,
    failure,
    connected,
  } = useAiChat({
    system: homeHelpSystemPrompt,
    tools: homeHelpMcpTools,
  });
  const isConnected = connected && state.status === 'connected';
  const processing = isConnected ? aiBusy : isProcessing;

  useEffect(() => {
    const transcript = transcriptRef.current;
    if (transcript) transcript.scrollTop = transcript.scrollHeight;
  }, [isProcessing, aiBusy, messages, turns]);

  useEffect(() => {
    homeHelpMcpTools.authorizationChanged();
  }, [isConnected]);

  useEffect(() => {
    if (!isConnected && aiBusy) stop();
  }, [isConnected, aiBusy, stop]);

  const nextMessageId = () => {
    messageSequence.current += 1;
    return `message-${messageSequence.current}`;
  };

  const sendQuestion = (question: string) => {
    const text = question.trim();
    if (!text || processing) return;

    if (isConnected) {
      setDraft('');
      void send(text);
      return;
    }

    const response = getSupportResponse(text);
    const messageId = nextMessageId();
    setMessages((currentMessages) => [
      ...currentMessages,
      { id: messageId, role: 'customer', text, topic: response.topic },
    ]);
    setDraft('');
    setIsProcessing(true);

    window.setTimeout(() => {
      setMessages((currentMessages) => [
        ...currentMessages,
        {
          id: nextMessageId(),
          role: 'assistant',
          text: response.answer,
          topic: response.topic,
          offersSupportRequest: response.offersSupportRequest,
        },
      ]);
      setIsProcessing(false);
    }, 350);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    sendQuestion(draft);
  };

  return (
    <section className="chat-card" id="chat" aria-labelledby="chat-title">
      <div className="chat-card-header">
        <div className="assistant-identity">
          <div className="assistant-avatar" aria-hidden="true"><BrandMark /></div>
          <div>
            <h2 id="chat-title">HomeHelp assistant</h2>
            <p>{isConnected ? 'TensorPass AI · HomeHelp MCP tools' : 'Local demo support · built-in help guide'}</p>
          </div>
        </div>
        <ConnectionStatus state={state} />
      </div>

      <div
        className="chat-transcript"
        aria-live="polite"
        aria-relevant="additions text"
        ref={transcriptRef}
      >
        {isConnected ? (
          <>
            {turns.length === 0 && (
              <div className="message-row assistant-message">
                <div className="message-avatar" aria-hidden="true"><BrandMark /></div>
                <div className="message-content">
                  <p>Hi! I’m connected through TensorPass AI. Ask about home services, booking demonstrations, or support requests.</p>
                </div>
              </div>
            )}
            {turns.map((turn, turnIndex) => (
              <div className="conversation-turn" key={`${turn.question}-${turnIndex}`}>
                <div className="message-row customer-message">
                  <div className="message-content"><p>{turn.question}</p></div>
                </div>
                {turn.tools.map((activity) => (
                  <div className="tool-activity" key={activity.call.id} aria-live="polite">
                    {(() => {
                      const failed =
                        activity.result !== null &&
                        (activity.result.startsWith('Tool error:')
                          || activity.result.startsWith('MCP error'));
                      return (
                        <span
                          className={
                            activity.result === null
                              ? 'tool-activity-dot is-running'
                              : failed
                                ? 'tool-activity-dot is-failed'
                                : 'tool-activity-dot'
                          }
                        />
                      );
                    })()}
                    <span>
                      {activity.result === null
                        ? `Using ${activity.call.name}`
                        : activity.result.startsWith('Tool error:')
                          || activity.result.startsWith('MCP error')
                          ? `Failed ${activity.call.name}`
                          : `Used ${activity.call.name}`}
                    </span>
                  </div>
                ))}
                {(turn.answer || aiBusy) && (
                  <div className="message-row assistant-message">
                    <div className="message-avatar" aria-hidden="true"><BrandMark /></div>
                    <div className="message-content">
                      {turn.answer ? <p>{turn.answer}</p> : (
                        <output className="typing-indicator" aria-label="Generating TensorPass AI response">
                          <span /><span /><span /><span className="sr-only">Generating response</span>
                        </output>
                      )}
                      {turn.stopped && <span className="message-note">Response stopped</span>}
                      {turn.failed && <span className="message-note">The AI response could not be completed.</span>}
                    </div>
                  </div>
                )}
              </div>
            ))}
            {(aiError || refusal) && (
              <div className="message-row assistant-message">
                <div className="message-avatar" aria-hidden="true"><BrandMark /></div>
                <div className="message-content">
                  <p role="alert">
                    {aiError
                      ?? (refusal ? 'TensorPass could not complete this response. Please try again or use the local demo assistant.' : 'TensorPass could not complete this response.')}
                  </p>
                </div>
              </div>
            )}
            {failure && !aiError && !refusal && (
              <div className="message-row assistant-message">
                <div className="message-avatar" aria-hidden="true"><BrandMark /></div>
                <div className="message-content">
                  <p role="alert">The TensorPass AI connection could not complete the response. Please try again.</p>
                </div>
              </div>
            )}
          </>
        ) : (
          <>
            {messages.map((message) => (
              <div
                className={`message-row ${message.role === 'customer' ? 'customer-message' : 'assistant-message'}`}
                key={message.id}
              >
                {message.role === 'assistant' && (
                  <div className="message-avatar" aria-hidden="true"><BrandMark /></div>
                )}
                <div className="message-content">
                  <p>{message.text}</p>
                  {message.topic && (
                    <span className={`message-topic ${message.role === 'customer' ? 'customer-message-topic' : ''}`}>
                      Topic · {getSupportTopicLabel(message.topic)}
                    </span>
                  )}
                  {message.offersSupportRequest && (
                    <button
                      className="support-request-link"
                      onClick={() => setTicketFormOpen(true)}
                      type="button"
                    >
                      Open demo support request
                    </button>
                  )}
                </div>
              </div>
            ))}

            {isProcessing && (
              <output className="typing-indicator" aria-label="Checking the local help guide">
                <span /><span /><span /><span className="sr-only">Checking the local help guide</span>
              </output>
            )}
          </>
        )}
      </div>

      <div className="suggested-questions">
        <p>Try asking</p>
        <div className="suggestion-list">
          {suggestedQuestions.map((question) => (
            <button
              className="suggestion-button"
              disabled={processing}
              key={question}
              onClick={() => sendQuestion(question)}
              type="button"
            >
              {question}
            </button>
          ))}
        </div>
      </div>

      <form className="chat-composer" onSubmit={handleSubmit}>
        <label className="sr-only" htmlFor="chat-input">Your question</label>
        <input
          id="chat-input"
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Ask a home-service question..."
          value={draft}
          disabled={processing}
        />
        <button
          className="send-button"
          type="submit"
          disabled={!draft.trim() || processing}
          aria-label="Send message"
        >
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="m4 12 16-8-5 16-3-7-8-1Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
            <path d="m12 13 8-9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>
      </form>
      <p className="local-mode-note">
        {isConnected
          ? 'Responses use your TensorPass-connected AI account. Avoid personal, sensitive, or account credential information. MCP requests are demonstration-only.'
          : 'Local demo responses only. Do not enter personal or sensitive information; nothing is sent to TensorPass or a support team.'}
      </p>

      <div className="chat-tools">
        <BookingLookup />
        <SupportTicketForm open={ticketFormOpen} onOpenChange={setTicketFormOpen} />
      </div>
    </section>
  );
}
