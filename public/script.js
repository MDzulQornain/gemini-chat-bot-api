document.addEventListener('DOMContentLoaded', () => {
  const chatForm = document.getElementById('chat-form');
  const userInput = document.getElementById('user-input');
  const chatBox = document.getElementById('chat-box');

  let conversation = [];

  // Function to format bot's response (Markdown to HTML)
  function formatResponse(text) {
    // Replace **text** with <strong>text</strong>
    let formattedText = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    // Replace newlines with <br> for proper line breaks
    formattedText = formattedText.replace(/\n/g, '<br>');
    return formattedText;
  }

  chatForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const userMessage = userInput.value.trim();
    if (!userMessage) {
      return;
    }

    // Add user message to UI (using textContent to prevent HTML injection from user)
    addMessageToChatBox('user', userMessage, false);
    // Add user message to conversation history
    conversation.push({ role: 'user', text: userMessage });

    userInput.value = '';

    // Show "Thinking..." message
    const thinkingMessage = addMessageToChatBox('bot', 'Thinking...', false);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ conversation }),
      });

      if (!response.ok) {
        thinkingMessage.textContent = 'Failed to get response from server.';
        // Don't add the failed response to conversation history
        return;
      }

      const data = await response.json();

      if (data.result) {
        // Format and update the "Thinking..." message with the actual response
        thinkingMessage.innerHTML = formatResponse(data.result);
        // Add raw AI response to conversation history
        conversation.push({ role: 'model', text: data.result });
      } else {
        thinkingMessage.textContent = 'Sorry, no response received.';
      }
    } catch (error) {
      console.error('Error:', error);
      thinkingMessage.textContent = 'Failed to get response from server.';
    }
  });

  function addMessageToChatBox(role, content, isHTML = false) {
    const messageElement = document.createElement('div');
    messageElement.classList.add('message', `${role}-message`);
    
    if (isHTML) {
      messageElement.innerHTML = content;
    } else {
      messageElement.textContent = content;
    }
    
    chatBox.appendChild(messageElement);
    chatBox.scrollTop = chatBox.scrollHeight;
    return messageElement; // Return the element to allow updating it later
  }
});
