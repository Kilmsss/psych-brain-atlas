"""Rebuild the offline bibliography from PubMed, never from the running viewer."""
import json
from urllib.request import urlopen
import xml.etree.ElementTree as ET

from source import ROOT

# Research design and a title fragment already checked against the article.
SOURCES = {
    "19490086": ("人体任务 fMRI", "specific role for posterior dorsolateral striatum"),
    "19776734": ("跨物种综述", "rodent homologies in action control"),
    "25740507": ("人体多变量 fMRI", "associative content of brain structures"),
    "35963543": ("人体 fMRI 荟萃分析", "everyday-life vs laboratory-developed habits"),
    "22933790": ("人体扩散 MRI", "corticostriatal connectivity underlies"),
    "27069376": ("解剖综述 · 含灵长类示踪", "Corticostriatal circuitry"),
    "19812543": ("灵长类解剖与人体影像综述", "The reward circuit"),
    "29921146": ("抑郁症 fMRI 与 EEG 荟萃分析", "Reward Processing in Depression"),
    "3085570": ("基底节环路模型 · 综述", "Parallel organization of functionally segregated"),
    "15708631": ("感觉运动环路综述", "Somatotopy in the basal ganglia"),
    "7891852": ("解剖模型 · 评述", "open interconnected rather than closed"),
    "38594324": ("跨诊断综述", "From compulsivity to compulsion"),
    "26122585": ("人体 fMRI 荟萃分析", "Neural signatures of human fear conditioning"),
    "40849409": ("人体多中心 fMRI", "fear conditioning and sources of variability"),
    "9620698": ("人体任务 fMRI", "Human amygdala activation"),
    "29530516": ("人体 fMRI 荟萃分析", "Fear extinction in the human brain"),
    "17217927": ("人体任务 fMRI", "Recall of fear extinction in humans"),
    "29981423": ("跨物种综述", "translational perspective on neural circuits"),
    "23765157": ("人体影像荟萃分析", "Cognitive reappraisal of emotion"),
    "31278951": ("人体 fMRI 荟萃分析", "fear extinction and cognitive reappraisal"),
    "20171926": ("认知神经科学综述", "multiple-demand"),
    "10846167": ("人体任务 fMRI", "Dissociating the role of the dorsolateral"),
    "28320224": ("跨诊断影像荟萃分析", "Cognitive Control Across Psychiatric Disorders"),
    "21908230": ("理论模型 · 综述", "triple network model"),
    "20512370": ("功能网络模型 · 综述", "network model of insula function"),
    "18400922": ("解剖与功能综述", "default network"),
    "26632990": ("人体静息态 fMRI", "Dynamic Resting-State Functional Connectivity in Major Depression"),
    "17329432": ("人体静息态 fMRI", "salience processing and executive control"),
    "29301039": ("人体 PET/SPECT 荟萃分析", "test of the mesolimbic hypothesis"),
    "30621912": ("人体影像与机制综述", "Schizophrenia, Dopamine and the Striatum"),
    "38203281": ("神经内分泌综述 · 含动物实验", "Tuberoinfundibular Dopamine Neurons"),
    "11739329": ("神经内分泌综述", "prolactin (PRL) inhibitor"),
    "40830715": ("临床试验荟萃分析", "Antipsychotic-Related Prolactin Changes"),
    "37537284": ("临床试验荟萃分析", "receptor occupancy and extrapyramidal side-effects"),
    "30446950": ("多巴胺通路综述", "Functions, Signaling, and Association"),
    "17408759": ("神经解剖综述 · 含动物示踪", "Dopamine neuron systems"),
    "22832566": ("人体静息态 fMRI", "organization of the human striatum"),
}


def reference(entry):
    key = entry.findtext("MedlineCitation/PMID")
    paper = entry.find("MedlineCitation/Article")
    kind, expected = SOURCES[key]
    title = "".join(paper.find("ArticleTitle").itertext())
    assert expected.casefold() in title.casefold(), (key, title)
    names = []
    for author in paper.findall("AuthorList/Author"):
        if author.findtext("LastName"):
            names.append(author.findtext("LastName") + " " + author.findtext("Initials", ""))
        elif author.findtext("CollectiveName"):
            names.append(author.findtext("CollectiveName"))
    authors = ", ".join(names[:5]) + (", et al." if len(names) > 5 else "")
    journal = paper.findtext("Journal/ISOAbbreviation")
    year = paper.findtext("Journal/JournalIssue/PubDate/Year") or paper.findtext("ArticleDate/Year")
    doi = entry.findtext("PubmedData/ArticleIdList/ArticleId[@IdType='doi']", "")
    assert all([journal, title, authors, year, key])
    return key, dict(pmid=key, title=title, authors=authors, year=year, journal=journal, doi=doi, kind=kind)


if __name__ == "__main__":
    url = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pubmed&retmode=xml&id="
    with urlopen(url + ",".join(SOURCES), timeout=40) as response:
        papers = dict(reference(p) for p in ET.parse(response).findall("PubmedArticle"))
    assert papers.keys() == SOURCES.keys()
    target = ROOT / "src" / "data" / "references.json"
    target.write_text(json.dumps(papers, ensure_ascii=False, indent=2), encoding="utf-8")
    print("Verified PubMed IDs, titles, authors, year and journal:", len(papers))
