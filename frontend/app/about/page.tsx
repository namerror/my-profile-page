import { markdownToHtml } from "../lib/markdown";

export default async function AboutPage() {
    const aboutMarkdown = `
Welcome to my website! I'm a computer enthusiast currently pursuing my Bachelor's degree in Computer Science at UMass Amherst. 

I started with programming at 11 and I'm still passionate about learning new things in this field. My recent interests include: AI, Blockchain, Game Development, Robotics

I started this website as a reward system to motivate myself to complete my projects and learn new skills. Now I use it to share my profile and connect with like-minded people. I hope you find it interesting.

*Edited Jan 17. 2026*
`;


    const aboutHtml = await markdownToHtml(aboutMarkdown);

    return (
        <main className="editorial about-page">
            <h1 className="display-title">About <strong>Me</strong></h1>
            <article className="prose prose-lg reading" dangerouslySetInnerHTML={{ __html: aboutHtml }} />
        </main>
    );
}
