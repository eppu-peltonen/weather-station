import { createContext, useContext } from "react"

interface TabsContextType {
	activeTab: string
	setActiveTab: (id: string) => void
}

const TabsContext = createContext<TabsContextType | undefined>(undefined)

function useTabs() {
	const context = useContext(TabsContext)
	if (!context) {
		throw new Error("Tab components must be used within a Tabs")
	}
	return context
}

export { useTabs }
export default TabsContext
