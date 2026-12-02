import ollama
client = ollama.Client()
model = "llama3:latest"
closed_prompt=intput("enter closed-ended prompt:")
prompts = {
    "closed-ended":closed_prompt"
}
for name,prompt in prompts.items() :
    print("\n--",name,"--"")
    response=client.chat(model=model,messages = [
        {"role":"user","content":prompt}
    ])
    print(response["message"]["content"])
    
