const chatsContainer = document.querySelector(".chats-container");
const container = document.querySelector(".container");
const promptForm = document.querySelector(".prompt-form");
const promptInput = document.querySelector(".prompt-input");
const fileInput = document.querySelector("#file-input");
const fileUploadWrapper = document.querySelector(".file-upload-wrapper");
const themeToggle = document.querySelector("#theme-toggle-btn")

// API SETUP
const API_KEY = "AIzaSyCDKT89U-_jytwA4LqUsk1YtglLiqqVzzY";
const API_URL =`https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${API_KEY}`;

let typingInterval, controller;
const chatHistory = [];

let userData = { message: "",file: {}};

//Function to create message element
const createMsgElement = (content , ...classes)=>{
    const div = document.createElement("div");
    div.classList.add("message" , ...classes);
    div.innerHTML = content;
    return div;
  
}
const  scrollToBottom = () => container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });


//Simulate typing effect for bot responses
const typingEffect = (text, textElement, botMsgDiv) => {
  textElement.textContent = "";
  let index = 0;

  typingInterval = setInterval(() => {
    if (index < text.length) {
      textElement.textContent += text.charAt(index);
      index++;
      scrollToBottom();
    } else {
      clearInterval(typingInterval);
      botMsgDiv.classList.remove("loading");
        document.body.classList.remove("bot-responding");
    }
  }, 25); // smoother typing
};

//Function to generate response from API
const generateResponse = async (botMsgDiv) => {
    const textElement = botMsgDiv.querySelector(".message-text");
    controller = new AbortController();
// Append user message and file (if any) to chat history
    chatHistory.push({
        role: "user",
        parts: [{ text: userData.message }, ...(userData.file.data ? [{ inline_data:(({ fileName,isImage,...rest}) =>rest)(userData.file) }] : [])]
    });

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ contents: chatHistory }),
            signal: controller.signal
        });

        const data = await response.json();
        if (!response.ok) throw new Error(data.error.message);

        const responseText = data.candidates[0].content.parts[0].text
            .replace(/\*\*([^*]+)\*\*/g, "$1")
            .trim();

        typingEffect(responseText, textElement, botMsgDiv);

        chatHistory.push({ role: "model",parts: [{ text: responseText }] });
        console.log(chatHistory);

    } catch (error) {
      textElement.style.color = "#d62939"
        textElement.textContent = error.name === "AbortError" ? "Response Generation Stopped" : error.message;
             botMsgDiv.classList.remove("loading");
        document.body.classList.remove("bot-responding");
        // 3Element.textContent = "❌ Error getting response";
    } finally{
         userData.file = {}
    }
};


   

            
    
    //Handle the form submission
const handleFormSubmit = (e) => {
  e.preventDefault();

  const userMessage = promptInput.value.trim();

  // allow text OR file
  if (!userMessage || document.body.classList.remove("bot-responding") && !userData.file.data) return;

  promptInput.value = "";
  userData.message = userMessage;
  document.body.classList.add("bot-responding", "chats-active");
   fileUploadWrapper.classList.remove("active", "img-attached" , "file-attached");

  // ---------- USER MESSAGE HTML ----------
  let userMsgHTML = "";

  if (userMessage) {
    userMsgHTML += `<p class="message-text"></p>`;
  }

  if (userData.file.data) {
    if (userData.file.isImage) {
      userMsgHTML += `
        <img
          src="data:${userData.file.mime_type};base64,${userData.file.data}"
          class="image-attachment"
        >
      `;
    } else {
      userMsgHTML += `
        <p class="file-attachment">
          <span class="material-symbols-rounded">description</span>
          <span class="file-name">${userData.file.fileName}</span>
        </p>
      `;
    }
  }

  const userMsgDiv = createMsgElement(userMsgHTML, "user-message");

  if (userMessage) {
    userMsgDiv.querySelector(".message-text").textContent = userMessage;
  }

  chatsContainer.appendChild(userMsgDiv);
  scrollToBottom();

  // ---------- BOT MESSAGE ----------
  setTimeout(() => {
    const botMsgHTML = `
      <img src="gemini-chatbot-logo.svg" class="avatar">
      <p class="message-text">Just a Sec...</p>
    `;
    const botMsgDiv = createMsgElement(botMsgHTML, "bot-message", "loading");

    chatsContainer.appendChild(botMsgDiv);
    scrollToBottom();

    generateResponse(botMsgDiv);
  }, 600);
};

//handle file input
fileInput.addEventListener("change", () => {
    const file = fileInput.files[0];
    if (!file) return;


    const  isImage = file.type.startsWith("image/");
    // console.log("Selected file:", file);
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (e) => {
    fileInput.value = "";
    const base64String = e.target.result.split(",")[1];

    if (isImage) {
        fileUploadWrapper.querySelector(".file-preview").src = e.target.result;
        fileUploadWrapper.classList.add("active", "img-attached");
    } else {
        fileUploadWrapper.classList.add("active", "file-attached");
    }

    userData.file = {
        fileName: file.name,
        data: base64String,
        mime_type: file.type,
        isImage
    };
    };


});

//Handle cancel file upload
document.querySelector("#cancel-file-btn").addEventListener("click", () => {
     userData.file = {};
     fileUploadWrapper.classList.remove("active", "img-attached" , "file-attached");
});
//stop ongoing response
document.querySelector("#stop-response-btn").addEventListener("click", () => {
     userData.file = {};
     controller?.abort();
     clearInterval(typingInterval);
         chatsContainer.querySelector(".bot-message.loading").botMsgDiv.classList.remove("loading");
        document.body.classList.remove("bot-responding");
});


//Handle delete file upload
document.querySelector("#delete-chats-btn").addEventListener("click", () => {
   chatHistory.length = 0;
   chatsContainer.innerHTML = "";
    document.body.classList.remove("bot-responding" , "chats-active");
});

//Handle Suggestion Click
document.querySelectorAll(".suggestion-items").forEach(item => {
    item.addEventListener("click", () => {
        promptInput.value = item.querySelector(".text").textContent;
        promptForm.dispatchEvent(new Event("submit"));
    });
    });

  //show hide controls for mobile on prompt input focus
  document.addEventListener("click", ({ target }) => {
    const wrapper = document.querySelector(".prompt-wrapper");
    const shouldHide = target.classList.contains("prompt-input") || (wrapper.classList.contains
      ("hide-controls") && (target.id === "add-file-btn" || target.id === "stop-response-btn"));
      wrapper.classList.toggle("hide-controls" , shouldHide);
  })

//Toggle dark/light theme
themeToggle.addEventListener("click", () => {
  const islightTheme = document.body.classList.toggle("light-theme");
  localStorage.setItem("themeColor", islightTheme ? "light_mode" : "dark_mode")
  themeToggle.textContent = islightTheme ? "dark_mode" : "light_mode";
});


// Set initial theme based on localStorage
const islightTheme = localStorage.getItem("themeColor") === "light_mode";

document.body.classList.toggle("light-theme", islightTheme);
themeToggle.textContent = islightTheme ? "dark_mode" : "light_mode";


promptForm.addEventListener("submit", handleFormSubmit);
promptForm.querySelector("#add-file-btn").addEventListener("click", () => fileInput.click());